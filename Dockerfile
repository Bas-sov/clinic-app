# Образ «Эконом Клиники»: фронтенд (nginx) + API (FastAPI) + PostgreSQL в одном контейнере.
# Запуск: docker run -d -p 8080:80 -v econom-data:/data econom-clinic → http://localhost:8080

# ---------- 1. Сборка фронтенда ----------
# Собранный фронтенд (HTML/JS/CSS) одинаков для любого процессора, поэтому собираем его
# в архитектуре машины сборки ($BUILDPLATFORM) — без медленной эмуляции для arm64.
FROM --platform=$BUILDPLATFORM node:24-slim AS frontend
WORKDIR /build
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# Адрес API относительный: фронтенд и API отдаются с одного адреса через nginx.
RUN VITE_API_URL=/api/v1 npm run build

# ---------- 2. Итоговый образ ----------
FROM python:3.13-slim-trixie

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DATA_DIR=/data

RUN apt-get update \
    && apt-get install -y --no-install-recommends nginx postgresql \
    && rm -rf /var/lib/apt/lists/* \
    && rm -f /etc/nginx/sites-enabled/default

WORKDIR /app
# Только рабочие зависимости: тестовые пакеты (pytest, httpx) серверу не нужны.
COPY backend/requirements.txt ./requirements.txt
RUN grep -viE '^(pytest|pytest-asyncio|httpx)==' requirements.txt > requirements.prod.txt \
    && pip install --no-cache-dir -r requirements.prod.txt

COPY backend/app ./backend/app
COPY db ./db
COPY --from=frontend /build/dist ./web
COPY docker/nginx.conf /etc/nginx/conf.d/clinic.conf
COPY docker/entrypoint.sh /entrypoint.sh
RUN sed -i 's/\r$//' /entrypoint.sh && chmod +x /entrypoint.sh

VOLUME ["/data"]
EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1/api/v1/clinic', timeout=4)"

ENTRYPOINT ["/entrypoint.sh"]
