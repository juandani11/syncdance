# DEFENSA: aplicación Celery que conecta Django con Redis y los workers.
# Flujo: autodescubre tareas, usa Redis como broker/resultado y carga el calendario de Beat.
# Clave: los videos, push y correos no bloquean la petición HTTP.
import os

from celery import Celery

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.development")

app = Celery("syncdance")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()
