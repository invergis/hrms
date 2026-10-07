#!/usr/bin/env bash
# Pull the latest main and rebuild/restart the stack. Run on the VPS.
set -euo pipefail
cd "$(dirname "$0")/.."

git pull --ff-only
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
docker image prune -f
docker compose -f docker-compose.prod.yml --env-file .env.production ps
