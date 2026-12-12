#!/bin/bash
# Запуск всего приложения в одном контейнере: PostgreSQL → API (uvicorn) → nginx.
# Данные (база, загруженные PDF, секрет JWT) лежат в $DATA_DIR — его монтируют как том.
set -euo pipefail

DATA_DIR="${DATA_DIR:-/data}"
PGDATA="$DATA_DIR/postgres"
PGBIN="$(ls -d /usr/lib/postgresql/*/bin | sort -V | tail -1)"
export UPLOAD_DIR="$DATA_DIR/uploads"

PGLOG_DIR="$DATA_DIR/logs"

mkdir -p "$PGDATA" "$UPLOAD_DIR" "$PGLOG_DIR" /var/run/postgresql
# PostgreSQL работает от пользователя postgres: ему нужны права на свои папки и журнал.
chown -R postgres:postgres "$PGDATA" "$PGLOG_DIR" /var/run/postgresql
chmod 700 "$PGDATA"

as_postgres() { su postgres -s /bin/bash -c "$*"; }

# Секрет JWT: задан при запуске — берём его; иначе создаём один раз и храним в томе,
# чтобы после перезапуска контейнера вход пользователей оставался действительным.
if [ -z "${JWT_SECRET:-}" ]; then
    if [ ! -s "$DATA_DIR/jwt_secret" ]; then
        python -c "import secrets; print(secrets.token_urlsafe(48))" > "$DATA_DIR/jwt_secret"
        chmod 600 "$DATA_DIR/jwt_secret"
    fi
    JWT_SECRET="$(cat "$DATA_DIR/jwt_secret")"
fi
export JWT_SECRET

first_run=0
if [ ! -s "$PGDATA/PG_VERSION" ]; then
    echo "[clinic] Первый запуск: создаю базу данных"
    as_postgres "$PGBIN/initdb -D '$PGDATA' -E UTF8 --locale=C.UTF-8 --auth=trust" > /dev/null
    first_run=1
fi

# База доступна только внутри контейнера (127.0.0.1), наружу порт не открыт.
as_postgres "$PGBIN/pg_ctl -D '$PGDATA' -l '$PGLOG_DIR/postgres.log' -w start \
    -o \"-c listen_addresses=127.0.0.1 -c unix_socket_directories=/var/run/postgresql\"" > /dev/null

if [ "$first_run" = 1 ]; then
    as_postgres "$PGBIN/createdb -h /var/run/postgresql clinic"
    echo "[clinic] Загружаю схему и тестовые данные"
    as_postgres "$PGBIN/psql -h /var/run/postgresql -d clinic -q -v ON_ERROR_STOP=1 -f /app/db/schema.sql" > /dev/null
    as_postgres "$PGBIN/psql -h /var/run/postgresql -d clinic -q -v ON_ERROR_STOP=1 -f /app/db/seed.sql" > /dev/null
fi

export DATABASE_URL="postgresql+asyncpg://postgres@127.0.0.1:5432/clinic"

cd /app/backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --proxy-headers &
api_pid=$!

nginx -g 'daemon off;' &
web_pid=$!

stop() {
    echo "[clinic] Останавливаю приложение"
    kill "$web_pid" "$api_pid" 2>/dev/null || true
    wait "$web_pid" "$api_pid" 2>/dev/null || true
    as_postgres "$PGBIN/pg_ctl -D '$PGDATA' -m fast -w stop" > /dev/null || true
}
trap 'stop; exit 0' TERM INT

echo "[clinic] Готово: приложение на порту 80 контейнера"
# Если упал API или nginx — останавливаем всё, чтобы Docker увидел сбой и мог перезапустить.
wait -n "$api_pid" "$web_pid"
code=$?
stop
exit "$code"
