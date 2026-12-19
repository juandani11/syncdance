# DEFENSA: worker Celery que envía los avisos guardados a FCM.
# Flujo: agrupa tokens por usuario, envía con reintento y marca pushed_at; Beat recoge pendientes.
# Clave: borra tokens que FCM declara inválidos; un fallo deja el aviso en la bandeja.
import logging
from collections import defaultdict
from datetime import timedelta

from celery import shared_task
from django.utils import timezone

from . import events, fcm
from .models import Notification, PushDevice

logger = logging.getLogger(__name__)

# Notifications older than this are no longer retried automatically: a phone
# that registers much later should not receive yesterday's stale alerts.
PUSH_RETRY_WINDOW = timedelta(hours=24)
PUSH_RETRY_BATCH = 200


def _tokens_by_user(notifications):
    tokens = defaultdict(list)
    for device in PushDevice.objects.filter(
        user_id__in={notification.user_id for notification in notifications}
    ):
        tokens[device.user_id].append(device.token)
    return tokens


def _push(notifications):
    """Push pending notifications. Returns (pushed, transient_failures).

    Notifications that were already pushed by a concurrent task are skipped;
    a transient failure leaves the notification unpushed for Celery or the
    periodic retry.
    """
    tokens = _tokens_by_user(notifications)
    pushed = 0
    transient = 0
    for notification in notifications:
        user_tokens = tokens.get(notification.user_id)
        if not user_tokens:
            continue
        try:
            result = fcm.send(
                user_tokens,
                title=notification.title,
                body=notification.body,
                data={
                    "notification_id": str(notification.pk),
                    "kind": notification.kind,
                    "route": notification.route,
                    "user_id": str(notification.user_id),
                },
            )
        except Exception:
            transient += 1
            logger.exception(
                "push failed",
                extra={"notification_id": notification.pk, "app_user_id": notification.user_id},
            )
            continue
        if result.stale_tokens:
            PushDevice.objects.filter(token__in=result.stale_tokens).delete()
            logger.info(
                "stale push tokens removed",
                extra={"notification_id": notification.pk, "tokens": len(result.stale_tokens)},
            )
        partial = bool(result.sent and result.transient_tokens)
        if result.sent:
            Notification.objects.filter(pk=notification.pk, pushed_at__isnull=True).update(
                pushed_at=timezone.now()
            )
            pushed += 1
            logger.info(
                "push sent",
                extra={
                    "notification_id": notification.pk,
                    "app_user_id": notification.user_id,
                    "sent": result.sent,
                },
            )
        if result.transient_tokens:
            # Only retry the notification when nothing reached a phone: once
            # a device has it, marking pushed_at avoids duplicate pushes.
            if not result.sent:
                transient += 1
            logger.warning(
                "push partial transient failures" if partial else "push not delivered yet",
                extra={
                    "notification_id": notification.pk,
                    "app_user_id": notification.user_id,
                    "transient_tokens": result.transient_tokens,
                    "failed_tokens": result.failed_tokens,
                },
            )
    return pushed, transient


@shared_task(
    bind=True,
    ignore_result=True,
    autoretry_for=(fcm.TransientPushError,),
    retry_backoff=30,
    retry_backoff_max=900,
    retry_jitter=True,
    max_retries=5,
)
def send_notifications(self, notification_ids):
    """Push saved notifications to their owners' phones. A failure never
    loses the notification: it stays in the inbox and Celery retries it."""
    notifications = list(
        Notification.objects.filter(
            pk__in=notification_ids, pushed_at__isnull=True
        ).select_related("user")
    )
    if not notifications:
        return
    _, transient = _push(notifications)
    if transient:
        # The ids include notifications that may already have been pushed;
        # the next attempt filters by pushed_at so nobody gets a duplicate.
        raise fcm.TransientPushError(
            f"{transient} notification(s) could not be pushed; retrying"
        )


@shared_task(ignore_result=True)
def retry_unsent_notifications():
    """Periodic (Celery Beat): retry recent notifications whose push failed
    or were created while their owner had no registered phone."""
    if not fcm.is_configured():
        return 0
    pending = list(
        Notification.objects.filter(
            pushed_at__isnull=True,
            created_at__gte=timezone.now() - PUSH_RETRY_WINDOW,
            user__push_devices__isnull=False,
        )
        .distinct()
        .select_related("user")
        .order_by("created_at")[:PUSH_RETRY_BATCH]
    )
    if not pending:
        return 0
    _, transient = _push(pending)
    logger.info(
        "push retry batch",
        extra={"pending": len(pending), "transient": transient},
    )
    return len(pending)


@shared_task(ignore_result=True)
def remind_due_assignments():
    """Periodic (Celery Beat): the day before a due date, students who have
    not met the goal yet are reminded once."""
    reminded = events.assignments_due_tomorrow()
    if reminded:
        logger.info("due reminders sent", extra={"count": reminded})
