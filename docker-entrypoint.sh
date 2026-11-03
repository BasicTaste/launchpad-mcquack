#!/bin/sh
set -e

PB=/pb/pocketbase
DATA=/pb_data

# Optional: create/update the PocketBase dashboard (/_/) superuser from env vars.
if [ -n "$PB_SUPERUSER_EMAIL" ] && [ -n "$PB_SUPERUSER_PASSWORD" ]; then
  "$PB" superuser upsert "$PB_SUPERUSER_EMAIL" "$PB_SUPERUSER_PASSWORD" --dir="$DATA" >/dev/null
  echo "Superuser $PB_SUPERUSER_EMAIL is ready."
fi

exec "$PB" serve \
  --http=0.0.0.0:8090 \
  --dir="$DATA" \
  --publicDir=/pb/pb_public \
  --migrationsDir=/pb/pb_migrations \
  --hooksDir=/pb/pb_hooks \
  --automigrate=false \
  --hooksWatch=false \
  "$@"
