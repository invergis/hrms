#!/usr/bin/env bash
# Dump the production database to /root/db-backups and keep 14 days. Run on
# the VPS, nightly from cron:
#   30 21 * * * root /opt/hrms/deploy/backup-db.sh >> /var/log/hrms-db-backup.log 2>&1
set -euo pipefail
cd "$(dirname "$0")/.."

DIR="${BACKUP_DIR:-/root/db-backups}"
mkdir -p "$DIR"
FILE="$DIR/appdb-$(date +%F-%H%M).dump"

# Write to a temp file so a failed dump never looks like a good backup.
if ! docker compose -f docker-compose.prod.yml --env-file .env.production \
  exec -T postgres pg_dump -U appuser -Fc appdb > "$FILE.tmp"; then
  rm -f "$FILE.tmp"
  echo "$(date) BACKUP FAILED"
  exit 1
fi
mv "$FILE.tmp" "$FILE"
find "$DIR" -name 'appdb-*.dump' -mtime +14 -delete
echo "$(date) OK $FILE $(du -h "$FILE" | cut -f1)"
