#!/usr/bin/env python3
"""Сборка и проверка Docker-образа «Эконом Клиники».

Запуск из корня репозитория:
    python3 docker/test.py                         # amd64
    python3 docker/test.py --platform linux/arm64  # arm64 (эмуляция)
    python3 docker/test.py --no-build              # проверить уже собранный образ

Нужны только Docker (с buildx) и Python 3 — сторонние пакеты не используются.
Скрипт поднимает контейнер на отдельном томе, проходит сценарий трёх ролей, перезапускает
контейнер, проверяет другой порт и в конце убирает за собой тестовые контейнеры и тома.
"""
import argparse
import json
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
import uuid
from datetime import date, timedelta

STAFF_PASSWORD = "economclinica"  # тестовый пароль из db/seed.sql
DOCTOR = "e.sokolova@medcenter-demo.ru"
ADMIN = "a.smirnova@medcenter-demo.ru"
MINI_PDF = b"%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n"

results = []


def step(name, ok, detail=""):
    results.append((name, ok, detail))
    mark = "ПРОЙДЕНО" if ok else "ОШИБКА "
    print(f"  [{mark}] {name}" + (f" — {detail}" if detail else ""), flush=True)
    return ok


def sh(*args, check=True):
    print("  $ " + " ".join(args), flush=True)
    return subprocess.run(args, check=check, text=True, capture_output=True)


class Api:
    def __init__(self, base):
        self.base = base.rstrip("/")

    def request(self, method, path, body=None, token=None, raw=None, content_type=None):
        data = raw
        headers = {}
        if body is not None:
            data = json.dumps(body).encode()
            headers["Content-Type"] = "application/json"
        if content_type:
            headers["Content-Type"] = content_type
        if token:
            headers["Authorization"] = "Bearer " + token
        req = urllib.request.Request(self.base + path, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                payload = r.read()
                return r.status, payload
        except urllib.error.HTTPError as e:
            return e.code, e.read()

    def json(self, method, path, body=None, token=None):
        status, payload = self.request(method, "/api/v1" + path, body=body, token=token)
        try:
            return status, json.loads(payload) if payload else None
        except json.JSONDecodeError:
            return status, payload.decode(errors="replace")


def wait_healthy(container, timeout):
    start = time.time()
    while time.time() - start < timeout:
        state = sh("docker", "inspect", "-f", "{{.State.Health.Status}}", container, check=False).stdout.strip()
        if state == "healthy":
            return True, f"{int(time.time() - start)} с"
        if state == "unhealthy":
            return False, "контейнер unhealthy"
        time.sleep(3)
    return False, f"не стал healthy за {timeout} с"


def login_code(container, contact):
    logs = subprocess.run(["docker", "logs", container], text=True, capture_output=True)
    codes = re.findall(rf"Код входа для {re.escape(contact)}: (\d{{6}})", logs.stdout + logs.stderr)
    return codes[-1] if codes else None


def scenario(api, container):
    """Основной сценарий. Возвращает состояние для проверки после перезапуска."""
    st, page = api.request("GET", "/")
    step("Главная страница отдаётся", st == 200 and b'id="root"' in page, f"HTTP {st}")
    st, page = api.request("GET", "/doctor/today")
    step("Адрес приложения /doctor/today отдаёт приложение (SPA)", st == 200 and b'id="root"' in page, f"HTTP {st}")
    st, page = api.request("GET", "/manifest.webmanifest")
    step("Манифест PWA доступен", st == 200 and b"name" in page, f"HTTP {st}")
    st, clinic = api.json("GET", "/clinic")
    step("API отвечает через nginx", st == 200 and "name" in clinic, f"{clinic.get('name') if st == 200 else st}")

    st, doc = api.json("POST", "/auth/doctor/login", {"email": DOCTOR, "password": STAFF_PASSWORD})
    if not step("Вход врача по паролю", st == 200 and "access_token" in doc, f"HTTP {st}"):
        return None
    doctor_token = doc["access_token"]
    st, adm = api.json("POST", "/auth/admin/login", {"email": ADMIN, "password": STAFF_PASSWORD})
    if not step("Вход администратора по паролю", st == 200 and "access_token" in adm, f"HTTP {st}"):
        return None
    admin_token = adm["access_token"]

    # Новый пациент: регистрация по коду из логов контейнера.
    contact = f"docker.test.{uuid.uuid4().hex[:6]}@example.com"
    st, _ = api.json("POST", "/auth/patient/request-code", {"contact": contact})
    code = login_code(container, contact)
    step("Код входа пациента появился в docker logs", st == 204 and code is not None, f"HTTP {st}")
    if not code:
        return None
    st, res = api.json("POST", "/auth/patient/verify-code", {"contact": contact, "code": code})
    step("Новый контакт → предложение зарегистрироваться", st == 200 and res.get("registration_required") is True)
    st, reg = api.json(
        "POST",
        "/auth/patient/register",
        {"contact": contact, "code": code, "last_name": "Докеров", "first_name": "Тест", "birth_date": "1990-01-01"},
    )
    if not step("Регистрация пациента", st == 200 and "access_token" in reg, f"HTTP {st}"):
        return None
    patient_token = reg["access_token"]

    # Слоты на ближайшие дни — чтобы проверка не зависела от дат в seed.sql.
    start = date.today() + timedelta(days=2)
    st, batch = api.json(
        "POST",
        "/admin/schedule/batch",
        {
            "doctor_id": 3,
            "date_from": start.isoformat(),
            "date_to": (start + timedelta(days=6)).isoformat(),
            "weekdays": [1, 2, 3, 4, 5, 6, 7],
            "start_time": "09:00",
            "end_time": "12:00",
            "slot_minutes": 30,
        },
        token=admin_token,
    )
    step("Администратор создаёт слоты врачу", st == 201, f"создано {batch.get('created')}, пропущено {batch.get('skipped')}" if st == 201 else f"HTTP {st}")

    st, doctor = api.json("GET", "/doctors/3", token=patient_token)
    st2, slots = api.json(
        "GET", f"/doctors/3/slots?date_from={start.isoformat()}&date_to={(start + timedelta(days=6)).isoformat()}", token=patient_token
    )
    if not step("Пациент видит врача и свободное время", st == 200 and st2 == 200 and len(slots) > 0, f"слотов: {len(slots) if st2 == 200 else st2}"):
        return None
    slot = slots[0]

    st, appt = api.json(
        "POST", "/patient/appointments", {"schedule_id": slot["id"], "service_id": doctor["consultation_service_id"]}, token=patient_token
    )
    if not step("Пациент записывается к врачу", st == 201, f"{slot['work_date']} {slot['start_time'][:5]}" if st == 201 else f"HTTP {st}: {appt}"):
        return None
    appt_id = appt["id"]

    st, seen = api.json("GET", f"/doctor/appointments/{appt_id}", token=doctor_token)
    step("Врач видит запись пациента", st == 200 and seen["patient"]["last_name"] == "Докеров", f"HTTP {st}")

    reason = "Проверка Docker-образа"
    st, cancel = api.json("POST", f"/admin/appointments/{appt_id}/cancel", {"reason": reason}, token=admin_token)
    step("Администратор отменяет запись с причиной", st == 200 and cancel["status"] == "canceled", f"HTTP {st}")
    st, mine = api.json("GET", f"/patient/appointments/{appt_id}", token=patient_token)
    step("Пациент видит отмену и причину", st == 200 and mine["status"] == "canceled" and mine["cancel_reason"] == reason)

    # PDF: администратор загружает в анализ пациента из seed, затем скачивает обратно.
    st, card = api.json("GET", "/admin/patients/1/card", token=admin_token)
    analysis_id = card["analyses"][0]["id"] if st == 200 and card["analyses"] else None
    boundary = "----clinic" + uuid.uuid4().hex
    body = (
        f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"test.pdf\"\r\n"
        "Content-Type: application/pdf\r\n\r\n"
    ).encode() + MINI_PDF + f"\r\n--{boundary}--\r\n".encode()
    st, _ = api.request(
        "POST", f"/api/v1/admin/analyses/{analysis_id}/file", raw=body, token=admin_token,
        content_type=f"multipart/form-data; boundary={boundary}",
    )
    step("Загрузка PDF в медкарту", st == 200, f"HTTP {st}")
    st, pdf = api.request("GET", f"/api/v1/admin/analyses/{analysis_id}/file", token=admin_token)
    step("Скачивание PDF обратно", st == 200 and pdf.startswith(b"%PDF"), f"{len(pdf)} байт")

    return {"patient_token": patient_token, "appt_id": appt_id, "analysis_id": analysis_id, "admin_token": admin_token}


def after_restart(api, state):
    st, me = api.json("GET", "/me", token=state["patient_token"])
    step("После перезапуска вход пациента сохранился (секрет JWT в томе)", st == 200 and me.get("last_name") == "Докеров", f"HTTP {st}")
    st, appt = api.json("GET", f"/patient/appointments/{state['appt_id']}", token=state["patient_token"])
    step("После перезапуска данные в базе на месте", st == 200 and appt["status"] == "canceled", f"HTTP {st}")
    st, pdf = api.request("GET", f"/api/v1/admin/analyses/{state['analysis_id']}/file", token=state["admin_token"])
    step("После перезапуска загруженный PDF на месте", st == 200 and pdf.startswith(b"%PDF"), f"HTTP {st}")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--platform", default="linux/amd64")
    p.add_argument("--image", default=None, help="имя образа (по умолчанию econom-clinic:<arch>)")
    p.add_argument("--no-build", action="store_true")
    p.add_argument("--port", type=int, default=18080)
    a = p.parse_args()

    arch = a.platform.split("/")[-1]
    image = a.image or f"econom-clinic:{arch}"
    name, volume = f"clinic-test-{arch}", f"clinic-test-{arch}"
    name2, volume2 = f"{name}-port", f"{volume}-port"
    # В эмуляции arm64 всё в разы медленнее.
    timeout = 900 if arch != "amd64" else 240

    def cleanup():
        for c in (name, name2):
            subprocess.run(["docker", "rm", "-f", c], capture_output=True)
        for v in (volume, volume2):
            subprocess.run(["docker", "volume", "rm", "-f", v], capture_output=True)

    print(f"\n=== Образ {image}, платформа {a.platform} ===", flush=True)
    cleanup()
    try:
        if not a.no_build:
            print("\n1. Сборка", flush=True)
            t = time.time()
            r = subprocess.run(["docker", "buildx", "build", "--platform", a.platform, "-t", image, "--load", "."])
            if not step("Образ собран", r.returncode == 0, f"{int(time.time() - t)} с"):
                return 1
        size = sh("docker", "image", "inspect", image, "-f", "{{.Size}} {{.Architecture}}", check=False).stdout.split()
        if size:
            step("Образ на месте", True, f"{int(size[0]) / 1024 / 1024:.0f} МБ, архитектура {size[1]}")

        print("\n2. Первый запуск на чистом томе", flush=True)
        sh("docker", "run", "-d", "--name", name, "--platform", a.platform, "-p", f"{a.port}:80", "-v", f"{volume}:/data", image)
        ok, detail = wait_healthy(name, timeout)
        if not step("Контейнер запустился и прошёл HEALTHCHECK", ok, detail):
            logs = sh("docker", "logs", "--tail", "60", name, check=False)
            print(logs.stdout + logs.stderr)  # ошибки контейнера идут в stderr
            return 1

        print("\n3. Сценарий трёх ролей", flush=True)
        api = Api(f"http://127.0.0.1:{a.port}")
        state = scenario(api, name)

        print("\n4. Перезапуск контейнера", flush=True)
        sh("docker", "restart", name)
        ok, detail = wait_healthy(name, timeout)
        step("Контейнер снова здоров после перезапуска", ok, detail)
        if ok and state:
            after_restart(api, state)

        print("\n5. Запуск на другом порту", flush=True)
        port2 = a.port + 1
        sh("docker", "run", "-d", "--name", name2, "--platform", a.platform, "-p", f"{port2}:80", "-v", f"{volume2}:/data", image)
        ok, detail = wait_healthy(name2, timeout)
        api2 = Api(f"http://127.0.0.1:{port2}")
        st, page = api2.request("GET", "/") if ok else (0, b"")
        st2, _ = api2.json("GET", "/clinic") if ok else (0, None)
        step(f"Приложение работает на порту {port2} без пересборки", ok and st == 200 and st2 == 200, detail)
    finally:
        print("\nУборка тестовых контейнеров и томов", flush=True)
        cleanup()

    failed = [r for r in results if not r[1]]
    print(f"\n=== ИТОГ ({a.platform}): пройдено {len(results) - len(failed)} из {len(results)} ===")
    for name_, _, detail in failed:
        print(f"  ОШИБКА: {name_} {detail}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
