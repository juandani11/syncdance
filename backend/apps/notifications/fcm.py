# DEFENSA: integración con Firebase Cloud Messaging usando Firebase Admin.
# Flujo: usa FIREBASE_CREDENTIALS, divide en lotes y reintenta errores transitorios.
# Clave: es opcional; sin credenciales no se envía push, pero la bandeja sigue funcionando.
"""Firebase Cloud Messaging, behind one function.

Without credentials (development, tests) nothing is sent and the inbox still
works. FIREBASE_CREDENTIALS is the path of the service-account JSON
downloaded from Firebase (Project settings → Service accounts); it is a
secret and never goes into the repository.

Transient FCM errors (unavailable, internal, quota, network) are retried for
the failed tokens only, with a short bounded backoff. Permanent token errors
(unregistered, sender mismatch, invalid argument) are reported as stale so
the worker can forget those phones. A push failure never loses the inbox
row: the notification stays unpushed and the periodic retry picks it up.
"""

import logging
import os
import time
from dataclasses import dataclass

logger = logging.getLogger(__name__)

_app = None

# Seconds to wait before each retry of transient failures. Bounded on purpose:
# the worker should not block forever, and Celery Beat also retries unpushed
# notifications in the background.
RETRY_DELAYS = (0.5, 1.5)
# FCM multicast accepts at most 500 tokens per call.
MAX_TOKENS_PER_CALL = 500


class TransientPushError(Exception):
    """FCM could not deliver now; the same notification may be retried later."""


@dataclass(frozen=True)
class PushResult:
    sent: int
    # Tokens FCM says no longer exist (app uninstalled, data cleared).
    stale_tokens: tuple[str, ...] = ()
    # Tokens that still failed with a transient error after every retry.
    transient_tokens: int = 0
    # Tokens rejected for a non-transient reason (bad payload, permissions).
    failed_tokens: int = 0


def credentials_path() -> str:
    return os.getenv("FIREBASE_CREDENTIALS", "").strip()


def is_configured() -> bool:
    path = credentials_path()
    return bool(path) and os.path.isfile(path)


def _firebase_app():
    global _app
    if _app is None:
        import firebase_admin
        from firebase_admin import credentials

        _app = firebase_admin.initialize_app(credentials.Certificate(credentials_path()))
    return _app


def _is_transient(error) -> bool:
    """Network and FCM-service hiccups worth retrying later."""
    from firebase_admin import exceptions

    transient = (
        exceptions.UnavailableError,
        exceptions.InternalError,
        exceptions.DeadlineExceededError,
        exceptions.ResourceExhaustedError,
        exceptions.AbortedError,
        exceptions.UnknownError,
        TimeoutError,
        ConnectionError,
        OSError,
    )
    return isinstance(error, transient)


def _send_chunk(tokens, *, title, body, data):
    from firebase_admin import messaging

    message = messaging.MulticastMessage(
        tokens=tokens,
        notification=messaging.Notification(title=title, body=body),
        data=data,
        android=messaging.AndroidConfig(
            priority="high",
            notification=messaging.AndroidNotification(channel_id="syncdance_general"),
        ),
    )
    return messaging.send_each_for_multicast(message, app=_firebase_app())


def _classify(response, tokens):
    """Split one FCM answer into sent, stale, transient and failed tokens."""
    from firebase_admin import exceptions, messaging

    stale = []
    transient = []
    failed = 0
    sent = 0
    for token, result in zip(tokens, response.responses, strict=True):
        if result.success:
            sent += 1
            continue
        error = result.exception
        permanent = (
            messaging.UnregisteredError,
            messaging.SenderIdMismatchError,
            exceptions.InvalidArgumentError,
        )
        server_config = (
            exceptions.PermissionDeniedError,
            exceptions.UnauthenticatedError,
        )
        if isinstance(error, permanent):
            stale.append(token)
        elif _is_transient(error):
            transient.append(token)
        else:
            failed += 1
            reason = (
                "push credentials rejected" if isinstance(error, server_config) else "push failed"
            )
            logger.error(
                reason,
                extra={"token_error": type(error).__name__, "error": str(error)},
            )
    return sent, stale, transient, failed


def _send_tokens(tokens, *, title, body, data) -> PushResult:
    """Send one chunk, retrying only the tokens with transient failures."""
    sent = 0
    stale: list[str] = []
    failed = 0
    pending = list(tokens)
    attempt = 0
    while pending:
        try:
            response = _send_chunk(pending, title=title, body=body, data=data)
        except Exception as error:
            if _is_transient(error) and attempt < len(RETRY_DELAYS):
                delay = RETRY_DELAYS[attempt]
                logger.warning(
                    "push retry after transient FCM error",
                    extra={"attempt": attempt + 1, "delay_s": delay, "error": str(error)},
                )
                if delay:
                    time.sleep(delay)
                attempt += 1
                continue
            logger.error(
                "push failed",
                extra={
                    "attempts": attempt + 1,
                    "transient": _is_transient(error),
                    "error": str(error),
                },
            )
            if _is_transient(error):
                return PushResult(sent, tuple(stale), len(pending), failed)
            return PushResult(sent, tuple(stale), 0, failed + len(pending))

        chunk_sent, chunk_stale, chunk_transient, chunk_failed = _classify(response, pending)
        sent += chunk_sent
        stale.extend(chunk_stale)
        failed += chunk_failed
        if not chunk_transient:
            break
        if attempt >= len(RETRY_DELAYS):
            logger.error(
                "push transient failures after retries",
                extra={"tokens": len(chunk_transient), "attempts": attempt + 1},
            )
            return PushResult(sent, tuple(stale), len(chunk_transient), failed)
        delay = RETRY_DELAYS[attempt]
        logger.warning(
            "push retry for transient tokens",
            extra={"tokens": len(chunk_transient), "attempt": attempt + 1, "delay_s": delay},
        )
        if delay:
            time.sleep(delay)
        pending = chunk_transient
        attempt += 1
    return PushResult(sent, tuple(stale), 0, failed)


def send(tokens, *, title, body, data) -> PushResult:
    """One message to several phones. `data` values must be strings."""
    # The same token may reach this list twice (two registrations); send once.
    tokens = list(dict.fromkeys(tokens))
    if not tokens:
        return PushResult(0, ())
    if not is_configured():
        logger.info("push skipped: FIREBASE_CREDENTIALS not configured")
        return PushResult(0, ())

    sent = 0
    stale: list[str] = []
    transient = 0
    failed = 0
    for start in range(0, len(tokens), MAX_TOKENS_PER_CALL):
        chunk = tokens[start : start + MAX_TOKENS_PER_CALL]
        result = _send_tokens(chunk, title=title, body=body, data=data)
        sent += result.sent
        stale.extend(result.stale_tokens)
        transient += result.transient_tokens
        failed += result.failed_tokens
    return PushResult(sent, tuple(stale), transient, failed)
