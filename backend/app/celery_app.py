from celery import Celery
from app.config import settings

broker_url = settings.REDIS_URL if settings.REDIS_URL else "memory://"

celery_app = Celery(
    "vether",
    broker=broker_url,
    include=["app.tasks.email"],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_always_eager=not bool(settings.REDIS_URL),
    task_eager_propagates=True,
    task_track_started=True,
    worker_prefetch_multiplier=1,
    task_default_queue="vether",
    broker_connection_retry_on_startup=True,
)
