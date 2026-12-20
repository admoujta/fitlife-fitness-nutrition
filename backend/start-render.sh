#!/usr/bin/env bash
set -eu

# Render Free has no pre-deploy hook. Run migrations on the direct endpoint
# before binding the HTTP port, then use the pooled URL for web requests.
: "${DATABASE_URL:?Missing pooled Neon URL}"
: "${DIRECT_DATABASE_URL:?Missing direct Neon URL}"
: "${PORT:?Missing Render port}"
DATABASE_URL="$DIRECT_DATABASE_URL" python manage.py migrate --noinput
unset DIRECT_DATABASE_URL

exec python -m gunicorn config.wsgi:application --bind "${GUNICORN_BIND_HOST:-0.0.0.0}:$PORT" \
  --workers 1 --threads 3 --timeout 60
