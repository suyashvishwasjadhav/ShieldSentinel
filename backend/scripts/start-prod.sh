#!/bin/bash
set -e

# Run migrations (Non-blocking so container starts even if DB is slow)
echo "Attempting database migrations..."
alembic upgrade head || echo "WARNING: Database migrations failed. Checking connection..."

# Check if we are running as API or WORKER
if [ "$SERVICE_TYPE" = "worker" ]; then
    echo "Starting Celery Worker..."
    # Cloud Run requires a process to listen on $PORT (8080)
    # We start a tiny python server in the background as a health check
    python3 -m http.server 8080 &
    celery -A workers.celery_app worker --loglevel=info --concurrency=4 -Q recon,dast,sast,ai,reports,default
else
    echo "Starting FastAPI API..."
    uvicorn main:app --host 0.0.0.0 --port 8080 --workers 4
fi
