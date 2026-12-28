#!/usr/bin/env bash
set -euo pipefail
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$ROOT"
STATE="$ROOT/.harness"
[ -f "$STATE/env" ] || exit 0
. "$STATE/env"
for name in api worker web; do
  [ -f "$STATE/$name.pid" ] && kill "$(cat "$STATE/$name.pid")" 2>/dev/null || true
  rm -f "$STATE/$name.pid"
done
if command -v docker >/dev/null 2>&1; then docker compose -p "$PROJECT" -f docker-compose.yml down; else podman compose -p "$PROJECT" -f docker-compose.yml down; fi
