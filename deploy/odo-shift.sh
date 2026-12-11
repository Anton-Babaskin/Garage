#!/usr/bin/env bash
# Исправить опечатку в пробеге в старых записях (см. scripts/odo-shift.cjs). Останавливает сайт на пару секунд.
set -euo pipefail
cd "${GARAGE_DIR:-/opt/garage}/deploy/docker"
docker compose stop app
docker compose run --rm --no-deps app node scripts/odo-shift.cjs "$@"
docker compose start app
sleep 2
docker compose exec -T app wget -qO- http://127.0.0.1:8080/healthz && echo
