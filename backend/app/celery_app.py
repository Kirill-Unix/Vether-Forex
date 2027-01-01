from celery import Celery

from app.config import settings

BROKER_URL = settings.REDIS_URL or "memory://"
CELERY_TASK_INCLUDE = ["app.tasks.email"]
CELERY_CONFIG = {
    "task_serializer": "json",
    "accept_content": ["json"],
    "result_serializer": "json",
    "timezone": "UTC",
    "enable_utc": True,
    "task_always_eager": not bool(settings.REDIS_URL),
    "task_eager_propagates": True,
    "task_track_started": True,
    "worker_prefetch_multiplier": 1,
    "task_default_queue": "vether",
    "broker_connection_retry_on_startup": True,
}

celery_app = Celery(
    "vether",
    broker=BROKER_URL,
    include=CELERY_TASK_INCLUDE,
)
celery_app.conf.update(CELERY_CONFIG)
