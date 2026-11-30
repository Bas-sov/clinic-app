from datetime import datetime

from sqlalchemy import exists, func, or_, select, tuple_, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import get_settings
from app.core.errors import BadRequestError, ConflictError, NotFoundError
from app.core.security import hash_password
from app.models import (
    Administrator,
    Appointment,
    AppointmentStatus,
    Doctor,
    Patient,
    Schedule,
    Service,
    ServiceCategory,
    SlotStatus,
    Specialty,
)
from app.schemas.admin_directory import (
    AdminCreateIn,
    AdminDoctorOut,
    AdminDoctorPage,
    AdminOut,
    AdminPatientOut,
    AdminPatientPage,
    AdminServiceOut,
    AdminSpecialtyOut,
    AdminUpdateIn,
    DoctorCreateIn,
    DoctorUpdateIn,
    PatientCreateIn,
    PatientUpdateIn,
    ServiceCreateIn,
    ServiceUpdateIn,
    SpecialtyIn,
)


def _now() -> datetime:
    return datetime.now(get_settings().clinic_tz).replace(tzinfo=None)


def _future_slot():
    now = _now()
    return tuple_(Schedule.work_date, Schedule.start_time) > tuple_(now.date(), now.time())


def _reject_nulls(changes: dict, fields: tuple[str, ...]) -> None:
    for field in fields:
        if field in changes and changes[field] is None:
            raise BadRequestError("field_required", f"Поле {field} нельзя очистить")


async def _check_unique(session: AsyncSession, model, exclude_id: int | None, phone: str | None, email: str | None) -> None:
    for column, value, code, text in (
        (model.phone, phone, "phone_taken", "Телефон уже используется"),
        (model.email, email, "email_taken", "Email уже используется"),
    ):
        if value is None:
            continue
        stmt = select(model.id).where(column == value)
        if exclude_id is not None:
            stmt = stmt.where(model.id != exclude_id)
        if await session.scalar(stmt.limit(1)):
            raise ConflictError(code, text)


async def _commit(session: AsyncSession) -> None:
    try:
        await session.commit()
    except IntegrityError:
        # Параллельный запрос успел занять тот же телефон или email.
        await session.rollback()
        raise ConflictError("conflict", "Данные изменились, повторите запрос") from None


def _like(search: str) -> str:
    return "%" + search.strip().replace("%", r"\%").replace("_", r"\_") + "%"


# ---------- Специальности ----------


async def list_specialties(session: AsyncSession) -> list[AdminSpecialtyOut]:
    rows = await session.scalars(select(Specialty).order_by(Specialty.name))
    return [AdminSpecialtyOut.model_validate(r) for r in rows]


async def _get_specialty(session: AsyncSession, specialty_id: int) -> Specialty:
    specialty = await session.get(Specialty, specialty_id)
    if specialty is None:
        raise NotFoundError("specialty_not_found", "Специальность не найдена")
    return specialty


async def _check_specialty_name(session: AsyncSession, name: str, exclude_id: int | None) -> None:
    stmt = select(Specialty.id).where(func.lower(Specialty.name) == name.lower())
    if exclude_id is not None:
        stmt = stmt.where(Specialty.id != exclude_id)
    if await session.scalar(stmt):
        raise ConflictError("specialty_exists", "Такая специальность уже есть")


async def create_specialty(session: AsyncSession, data: SpecialtyIn) -> AdminSpecialtyOut:
    await _check_specialty_name(session, data.name, None)
    specialty = Specialty(name=data.name)
    session.add(specialty)
    await _commit(session)
    return AdminSpecialtyOut.model_validate(specialty)


async def rename_specialty(session: AsyncSession, specialty_id: int, data: SpecialtyIn) -> AdminSpecialtyOut:
    specialty = await _get_specialty(session, specialty_id)
    await _check_specialty_name(session, data.name, specialty_id)
    specialty.name = data.name
    await _commit(session)
    return AdminSpecialtyOut.model_validate(specialty)


async def delete_specialty(session: AsyncSession, specialty_id: int) -> None:
    specialty = await _get_specialty(session, specialty_id)
    used = await session.scalar(
        select(
            exists().where(Doctor.specialty_id == specialty_id)
            | exists().where(Service.specialty_id == specialty_id)
        )
    )
    if used:
        raise ConflictError("specialty_in_use", "К специальности привязаны врачи или услуги")
    await session.delete(specialty)
    await session.commit()


# ---------- Врачи ----------


def _doctor_out(doctor: Doctor) -> AdminDoctorOut:
    return AdminDoctorOut(
        id=doctor.id,
        last_name=doctor.last_name,
        first_name=doctor.first_name,
        middle_name=doctor.middle_name,
        specialty=AdminSpecialtyOut.model_validate(doctor.specialty),
        phone=doctor.phone,
        email=doctor.email,
        experience_years=doctor.experience_years,
        cabinet=doctor.cabinet,
        education=doctor.education,
        is_active=doctor.is_active,
    )


async def _get_doctor(session: AsyncSession, doctor_id: int) -> Doctor:
    doctor = await session.scalar(
        select(Doctor)
        .where(Doctor.id == doctor_id)
        .options(selectinload(Doctor.specialty))
        .execution_options(populate_existing=True)
    )
    if doctor is None:
        raise NotFoundError("doctor_not_found", "Врач не найден")
    return doctor


async def _has_future_appointments(session: AsyncSession, doctor_id: int) -> bool:
    return bool(
        await session.scalar(
            select(
                exists()
                .where(Appointment.schedule_id == Schedule.id)
                .where(
                    Schedule.doctor_id == doctor_id,
                    Appointment.status == AppointmentStatus.PLANNED,
                    _future_slot(),
                )
            )
        )
    )


async def list_doctors(
    session: AsyncSession,
    limit: int,
    offset: int,
    search: str | None,
    specialty_id: int | None,
    include_inactive: bool,
) -> AdminDoctorPage:
    conditions = []
    if not include_inactive:
        conditions.append(Doctor.is_active.is_(True))
    if specialty_id is not None:
        conditions.append(Doctor.specialty_id == specialty_id)
    if search:
        full_name = func.concat_ws(" ", Doctor.last_name, Doctor.first_name, Doctor.middle_name)
        conditions.append(full_name.ilike(_like(search)))
    total = await session.scalar(select(func.count()).select_from(Doctor).where(*conditions))
    rows = await session.scalars(
        select(Doctor)
        .where(*conditions)
        .options(selectinload(Doctor.specialty))
        .order_by(Doctor.last_name, Doctor.first_name)
        .limit(limit)
        .offset(offset)
    )
    return AdminDoctorPage(items=[_doctor_out(d) for d in rows], total=total or 0)


async def get_doctor(session: AsyncSession, doctor_id: int) -> AdminDoctorOut:
    return _doctor_out(await _get_doctor(session, doctor_id))


async def create_doctor(session: AsyncSession, data: DoctorCreateIn) -> AdminDoctorOut:
    await _get_specialty(session, data.specialty_id)
    await _check_unique(session, Doctor, None, data.phone, data.email)
    doctor = Doctor(**data.model_dump(exclude={"password"}), password_hash=hash_password(data.password))
    session.add(doctor)
    await _commit(session)
    return await get_doctor(session, doctor.id)


async def update_doctor(session: AsyncSession, doctor_id: int, data: DoctorUpdateIn) -> AdminDoctorOut:
    doctor = await _get_doctor(session, doctor_id)
    changes = data.model_dump(exclude_unset=True)
    _reject_nulls(changes, ("last_name", "first_name", "specialty_id", "phone", "email"))

    new_specialty = changes.get("specialty_id")
    if new_specialty is not None and new_specialty != doctor.specialty_id:
        await _get_specialty(session, new_specialty)
        if await _has_future_appointments(session, doctor_id):
            raise ConflictError("doctor_has_appointments", "У врача есть будущие записи — сначала перенесите их")
    await _check_unique(session, Doctor, doctor_id, changes.get("phone"), changes.get("email"))

    for field, value in changes.items():
        setattr(doctor, field, value)
    await _commit(session)
    return await get_doctor(session, doctor_id)


async def set_doctor_password(session: AsyncSession, doctor_id: int, password: str) -> None:
    doctor = await _get_doctor(session, doctor_id)
    doctor.password_hash = hash_password(password)
    await session.commit()


async def deactivate_doctor(session: AsyncSession, doctor_id: int) -> AdminDoctorOut:
    doctor = await _get_doctor(session, doctor_id)
    if await _has_future_appointments(session, doctor_id):
        raise ConflictError("doctor_has_appointments", "У врача есть будущие записи — сначала перенесите или отмените их")

    future = (Schedule.doctor_id == doctor_id, Schedule.status != SlotStatus.BOOKED, _future_slot())
    has_history = exists().where(Appointment.schedule_id == Schedule.id)
    # Слоты без истории удаляем, а те, на которые когда-то записывались, только закрываем.
    await session.execute(Schedule.__table__.delete().where(*future, ~has_history))
    await session.execute(update(Schedule).where(*future).values(status=SlotStatus.UNAVAILABLE))
    doctor.is_active = False
    await session.commit()
    return await get_doctor(session, doctor_id)


async def activate_doctor(session: AsyncSession, doctor_id: int) -> AdminDoctorOut:
    doctor = await _get_doctor(session, doctor_id)
    doctor.is_active = True
    await session.commit()
    return await get_doctor(session, doctor_id)


# ---------- Администраторы ----------


async def _get_admin(session: AsyncSession, admin_id: int) -> Administrator:
    admin = await session.get(Administrator, admin_id)
    if admin is None:
        raise NotFoundError("admin_not_found", "Администратор не найден")
    return admin


async def list_admins(session: AsyncSession, include_inactive: bool) -> list[AdminOut]:
    stmt = select(Administrator).order_by(Administrator.last_name, Administrator.first_name)
    if not include_inactive:
        stmt = stmt.where(Administrator.is_active.is_(True))
    return [AdminOut.model_validate(a) for a in await session.scalars(stmt)]


async def get_admin(session: AsyncSession, admin_id: int) -> AdminOut:
    return AdminOut.model_validate(await _get_admin(session, admin_id))


async def create_admin(session: AsyncSession, data: AdminCreateIn) -> AdminOut:
    await _check_unique(session, Administrator, None, data.phone, data.email)
    admin = Administrator(**data.model_dump(exclude={"password"}), password_hash=hash_password(data.password))
    session.add(admin)
    await _commit(session)
    return AdminOut.model_validate(admin)


async def update_admin(session: AsyncSession, admin_id: int, data: AdminUpdateIn) -> AdminOut:
    admin = await _get_admin(session, admin_id)
    changes = data.model_dump(exclude_unset=True)
    _reject_nulls(changes, ("last_name", "first_name", "phone", "email"))
    await _check_unique(session, Administrator, admin_id, changes.get("phone"), changes.get("email"))
    for field, value in changes.items():
        setattr(admin, field, value)
    await _commit(session)
    return AdminOut.model_validate(admin)


async def set_admin_password(session: AsyncSession, admin_id: int, password: str) -> None:
    admin = await _get_admin(session, admin_id)
    admin.password_hash = hash_password(password)
    await session.commit()


async def set_admin_active(session: AsyncSession, admin_id: int, active: bool, current_admin_id: int) -> AdminOut:
    if not active and admin_id == current_admin_id:
        raise BadRequestError("cannot_deactivate_self", "Нельзя отключить собственную учётную запись")
    admin = await _get_admin(session, admin_id)
    admin.is_active = active
    await session.commit()
    return AdminOut.model_validate(admin)


# ---------- Услуги ----------


async def _get_service(session: AsyncSession, service_id: int) -> Service:
    service = await session.get(Service, service_id)
    if service is None:
        raise NotFoundError("service_not_found", "Услуга не найдена")
    return service


async def list_services(session: AsyncSession, category: ServiceCategory | None) -> list[AdminServiceOut]:
    stmt = select(Service).order_by(Service.category, Service.name)
    if category is not None:
        stmt = stmt.where(Service.category == category)
    return [AdminServiceOut.model_validate(s) for s in await session.scalars(stmt)]


async def get_service(session: AsyncSession, service_id: int) -> AdminServiceOut:
    return AdminServiceOut.model_validate(await _get_service(session, service_id))


async def create_service(session: AsyncSession, data: ServiceCreateIn) -> AdminServiceOut:
    if data.specialty_id is not None:
        await _get_specialty(session, data.specialty_id)
        taken = await session.scalar(
            select(Service.id).where(
                Service.specialty_id == data.specialty_id, Service.category == ServiceCategory.CONSULTATION
            )
        )
        if taken:
            raise ConflictError("consultation_exists", "У этой специальности уже есть услуга-приём")
    service = Service(**data.model_dump())
    session.add(service)
    await _commit(session)
    await session.refresh(service)
    return AdminServiceOut.model_validate(service)


async def update_service(session: AsyncSession, service_id: int, data: ServiceUpdateIn) -> AdminServiceOut:
    service = await _get_service(session, service_id)
    changes = data.model_dump(exclude_unset=True)
    _reject_nulls(changes, ("name", "price", "duration_minutes", "is_visible"))
    for field, value in changes.items():
        setattr(service, field, value)
    await _commit(session)
    # Перечитываем, чтобы цена вернулась в формате базы (3300.00, а не 3300).
    await session.refresh(service)
    return AdminServiceOut.model_validate(service)


# ---------- Пациенты ----------


def _patient_out(patient: Patient) -> AdminPatientOut:
    return AdminPatientOut(
        id=patient.id,
        medical_card_number=f"{patient.id:05d}",
        last_name=patient.last_name,
        first_name=patient.first_name,
        middle_name=patient.middle_name,
        birth_date=patient.birth_date,
        phone=patient.phone,
        email=patient.email,
        created_at=patient.created_at,
    )


async def _get_patient(session: AsyncSession, patient_id: int) -> Patient:
    patient = await session.get(Patient, patient_id)
    if patient is None:
        raise NotFoundError("patient_not_found", "Пациент не найден")
    return patient


async def list_patients(session: AsyncSession, limit: int, offset: int, search: str | None) -> AdminPatientPage:
    conditions = []
    if search and search.strip():
        pattern = _like(search)
        full_name = func.concat_ws(" ", Patient.last_name, Patient.first_name, Patient.middle_name)
        digits = "".join(ch for ch in search if ch.isdigit())
        options = [full_name.ilike(pattern), Patient.email.ilike(pattern)]
        if len(digits) >= 3:
            options.append(Patient.phone.like(f"%{digits}%"))
        conditions.append(or_(*options))
    total = await session.scalar(select(func.count()).select_from(Patient).where(*conditions))
    rows = await session.scalars(
        select(Patient)
        .where(*conditions)
        .order_by(Patient.last_name, Patient.first_name)
        .limit(limit)
        .offset(offset)
    )
    return AdminPatientPage(items=[_patient_out(p) for p in rows], total=total or 0)


async def get_patient(session: AsyncSession, patient_id: int) -> AdminPatientOut:
    return _patient_out(await _get_patient(session, patient_id))


async def create_patient(session: AsyncSession, data: PatientCreateIn) -> AdminPatientOut:
    await _check_unique(session, Patient, None, data.phone, data.email)
    patient = Patient(**data.model_dump())
    session.add(patient)
    await _commit(session)
    await session.refresh(patient)
    return _patient_out(patient)


async def update_patient(session: AsyncSession, patient_id: int, data: PatientUpdateIn) -> AdminPatientOut:
    patient = await _get_patient(session, patient_id)
    changes = data.model_dump(exclude_unset=True)
    _reject_nulls(changes, ("last_name", "first_name"))
    phone = changes.get("phone", patient.phone)
    email = changes.get("email", patient.email)
    if phone is None and email is None:
        raise BadRequestError("contact_required", "У пациента должен остаться телефон или email")
    await _check_unique(session, Patient, patient_id, changes.get("phone"), changes.get("email"))
    for field, value in changes.items():
        setattr(patient, field, value)
    await _commit(session)
    return _patient_out(patient)
