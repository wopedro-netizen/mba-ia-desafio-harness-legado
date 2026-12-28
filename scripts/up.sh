#!/usr/bin/env bash
set -euo pipefail

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$ROOT"
ID=$(printf '%s' "$ROOT" | cksum | awk '{print $1}')
STATE="$ROOT/.harness"
mkdir -p "$STATE/uploads"
COMPOSE=${COMPOSE_CMD:-}
if [ -z "$COMPOSE" ]; then
  if command -v docker >/dev/null 2>&1; then COMPOSE="docker compose"; else COMPOSE="podman compose"; fi
fi
free_port() { node -e "const n=require('net').createServer();n.listen(0,'127.0.0.1',()=>{console.log(n.address().port);n.close()})"; }
if [ -f "$STATE/env" ]; then . "$STATE/env"; else
  API_PORT=$(free_port); WEB_PORT=$(free_port); DB_PORT=$(free_port)
  while [ "$WEB_PORT" = "$API_PORT" ]; do WEB_PORT=$(free_port); done
  while [ "$DB_PORT" = "$API_PORT" ] || [ "$DB_PORT" = "$WEB_PORT" ]; do DB_PORT=$(free_port); done
  printf 'API_PORT=%s\nWEB_PORT=%s\nDB_PORT=%s\nPROJECT=balcao-%s\n' "$API_PORT" "$WEB_PORT" "$DB_PORT" "$ID" > "$STATE/env"
fi
export API_PORT WEB_PORT DB_PORT PROJECT="balcao-$ID"
$COMPOSE -p "$PROJECT" -f docker-compose.yml up -d
npm ci --prefix api
npm ci --prefix web
cat > api/.env <<EOF
DATABASE_URL=postgresql://balcao:balcao@localhost:${DB_PORT}/balcao
PORT=${API_PORT}
WEB_ORIGIN=http://localhost:${WEB_PORT}
UPLOAD_DIR=${STATE}/uploads
JWT_SECRET=dev-secret
AI_MODE=fake
TRIAGE_INTERVAL_MS=2000
EOF
printf 'VITE_API_URL=http://localhost:%s\n' "$API_PORT" > web/.env.local
npm --prefix api exec prisma migrate deploy
npm --prefix api run seed
git config core.hooksPath .githooks
if [ ! -f "$STATE/api.pid" ] || ! kill -0 "$(cat "$STATE/api.pid")" 2>/dev/null; then
  (cd api && nohup npm run start > "$STATE/api.log" 2>&1 & echo $! > "$STATE/api.pid")
fi
if [ ! -f "$STATE/worker.pid" ] || ! kill -0 "$(cat "$STATE/worker.pid")" 2>/dev/null; then
  (cd api && nohup npm run worker > "$STATE/worker.log" 2>&1 & echo $! > "$STATE/worker.pid")
fi
if [ ! -f "$STATE/web.pid" ] || ! kill -0 "$(cat "$STATE/web.pid")" 2>/dev/null; then
  (cd web && nohup npm run dev -- --host 127.0.0.1 --port "$WEB_PORT" > "$STATE/web.log" 2>&1 & echo $! > "$STATE/web.pid")
fi
printf 'API: http://localhost:%s\nFront: http://localhost:%s\nBanco: postgresql://balcao:balcao@localhost:%s/balcao\nAnexos: %s/uploads\n' "$API_PORT" "$WEB_PORT" "$DB_PORT" "$STATE"
