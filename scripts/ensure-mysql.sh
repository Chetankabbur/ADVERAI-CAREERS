#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

DATA_DIR="${ADVERAI_MYSQL_DATA_DIR:-/vercel/share/mysql-data}"
SOCKET="$DATA_DIR/mysql.sock"

port_is_open() {
  (exec 3<>/dev/tcp/127.0.0.1/3306) 2>/dev/null
}

if port_is_open; then
  echo "[ensure-mysql] MariaDB is already listening on 127.0.0.1:3306."
  exit 0
fi

if ! command -v mariadbd >/dev/null 2>&1; then
  echo "[ensure-mysql] Installing MariaDB server..."
  sudo dnf install -y -q mariadb1011-server
fi

if [ ! -d "$DATA_DIR/mysql" ]; then
  echo "[ensure-mysql] Initializing data directory at $DATA_DIR..."
  mkdir -p "$DATA_DIR"
  mariadb-install-db --datadir="$DATA_DIR" --auth-root-authentication-method=normal --skip-test-db >/dev/null
fi

echo "[ensure-mysql] Starting MariaDB..."
mariadbd \
  --datadir="$DATA_DIR" \
  --socket="$SOCKET" \
  --port=3306 \
  --bind-address=127.0.0.1 \
  --pid-file="$DATA_DIR/mysql.pid" \
  --skip-name-resolve &
MYSQL_PID=$!
trap 'kill "$MYSQL_PID" 2>/dev/null || true' EXIT

for _ in $(seq 1 40); do
  if [ -S "$SOCKET" ] && port_is_open; then
    break
  fi
  sleep 1
done

node scripts/bootstrap-mysql.mjs
node scripts/migrate-careers-db.mjs

wait "$MYSQL_PID"
