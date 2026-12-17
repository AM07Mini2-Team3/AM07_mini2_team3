#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
project="wh-smoke-$(openssl rand -hex 8)"
export WH_TEST_DB WH_TEST_PG WH_TEST_JWT WH_TEST_HMAC
WH_TEST_DB=$(openssl rand -hex 24)
WH_TEST_PG=$(openssl rand -hex 24)
WH_TEST_JWT=$(openssl rand -hex 32)
WH_TEST_HMAC=$(openssl rand -hex 32)
empty_env=".wh-smoke-$project.env"
(umask 077; set -C; : > "$empty_env")
dc() { MSYS_NO_PATHCONV=1 docker compose --env-file "$empty_env" -p "$project" -f compose.smoke.yaml "$@"; }
body=".wh-body-$project.tmp"
(umask 077; set -C; : > "$body")
cleanup() {
  local status=$?
  local cleanup_status=0
  trap - EXIT ERR
  if ! dc down -v --remove-orphans; then
    echo "Compose cleanup failed for $project" >&2
    cleanup_status=1
  fi
  if ! rm -f "$empty_env" "$body"; then
    echo "Temporary file cleanup failed for $project" >&2
    cleanup_status=1
  fi
  if (( status != 0 )); then
    exit "$status"
  fi
  exit "$cleanup_status"
}
trap cleanup EXIT
trap 'echo "FAIL at line $LINENO" >&2' ERR
dc config --quiet
if ! dc up --build -d --wait --wait-timeout 240; then
  dc logs --tail 70 api web
  exit 1
fi
url="http://127.0.0.1:${WH_TEST_PORT:-18080}"
echo "[1/5] API health"
health=$(curl -fsS --max-time 10 "$url/actuator/health")
echo "$health" | grep -Eq '"status"[[:space:]]*:[[:space:]]*"UP"'
if echo "$health" | grep -Eq '"(components|details)"'; then exit 1; fi
echo "[2/5] Anonymous access"
code=$(curl -sS --max-time 10 -o "$body" -w '%{http_code}' "$url/api/employees/me")
echo "Anonymous /api/employees/me = $code"
test "$code" = 401
echo "[3/5] Flyway and databases"
sql() { dc exec -T mariadb sh -c 'MYSQL_PWD="$MARIADB_PASSWORD" mariadb -N -B -u "$MARIADB_USER" "$MARIADB_DATABASE" -e "$1"' sh "$1" | tr -d '\r'; }
test "$(sql "SELECT COUNT(*) FROM flyway_schema_history WHERE version='1' AND success=1")" = 1
test "$(sql 'SELECT COUNT(*) FROM employees')" = 0
test "$(dc exec -T pgvector psql -U wh_test -d wh_vector_smoke -Atc 'SELECT COUNT(*) FROM public.vector_store' | tr -d '\r')" = 0
echo "[4/5] Nginx, SPA and bundled API URL"
dc exec -T web nginx -t
web="http://127.0.0.1:${WH_WEB_PORT:-18081}"
test "$(curl -fsS --max-time 10 "$web/healthz")" = OK
page=$(curl -fsS --max-time 10 "$web/login")
grep -q 'id="root"' <<< "$page"
dc exec -T web grep -rFq "$url/api" /usr/share/nginx/html/assets
echo "[5/5] CORS"
headers=$(curl -fsS --max-time 10 -D - -o "$body" -X OPTIONS "$url/api/employees/me" \
  -H "Origin: $web" -H 'Access-Control-Request-Method: GET' \
  -H 'Access-Control-Request-Headers: authorization')
printf '%s\n' "$headers" | tr -d '\r' | grep -iFx "Access-Control-Allow-Origin: $web"
echo 'PASS: API health, 401, V1, no demo accounts, pgvector, SPA, API URL, CORS'
