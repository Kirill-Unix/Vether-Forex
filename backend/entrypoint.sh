#!/bin/sh
if [ -n "$REDIS_URL" ] && [ "${RUN_CELERY_WORKER:-0}" = "1" ]; then
  celery -A app.celery_app worker --loglevel=info --concurrency=1 &
fi

exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}"
