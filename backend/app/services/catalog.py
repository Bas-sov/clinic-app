from datetime import date, datetime, timedelta

from sqlalchemy import ColumnElement, and_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import get_settings
from app.core.errors import BadRequestError, NotFoundError
from app.models import Doctor, Schedule, Service, ServiceCategory, SlotStatus, Specialty
from app.schemas.catalog import ClinicOut, DoctorDetailOut, DoctorOut, SlotOut, SpecialtyOut

DEFAULT_PERIOD_DAYS = 14
MAX_PERIOD_DAYS = 31


def _visible_consultation_join() -> ColumnElement[bool]:
    return and_(
        Service.specialty_id == Doctor.specialty_id,
        Service.category == ServiceCategory.CONSULTATION,
        Service.is_visible.is_(True),
    )


def _clinic_now() -> datetime:
    return datetime.now(get_settings().clinic_tz)


def get_clinic() -> ClinicOut:
    s = get_settings()
    return ClinicOut(
        name=s.clinic_name,
        address=s.clinic_address,
        phone=s.clinic_phone,
        email=s.clinic_email,
        working_hours=s.clinic_working_hours,
    )


async def list_specialties(session: AsyncSession) -> list[SpecialtyOut]:
    # Только специальности, на приём к которым можно записаться.
    stmt = (
        select(Specialty)
        .join(
            Service,
            and_(
                Service.specialty_id == Specialty.id,
                Service.category == ServiceCategory.CONSULTATION,
                Service.is_visible.is_(True),
            ),
        )
        .order_by(Specialty.name)
    )
    rows = (await session.scalars(stmt)).all()
    return [SpecialtyOut.model_validate(r) for r in rows]


async def list_services(session: AsyncSession, category: ServiceCategory | None) -> list[Service]:
    stmt = select(Service).where(Service.is_visible.is_(True)).order_by(Service.category, Service.name)
    if category is not None:
        stmt = stmt.where(Service.category == category)
    return list((await session.scalars(stmt)).all())


def _doctor_out(doctor: Doctor, service: Service, detail: bool = False) -> DoctorOut:
    data = dict(
        id=doctor.id,
        last_name=doctor.last_name,
        first_name=doctor.first_name,
        middle_name=doctor.middle_name,
        specialty=SpecialtyOut.model_validate(doctor.specialty),
        experience_years=doctor.experience_years,
        cabinet=doctor.cabinet,
        consultation_service_id=service.id,
        consultation_price=service.price,
    )
    if detail:
        return DoctorDetailOut(**data, education=doctor.education)
    return DoctorOut(**data)


def _bookable_doctors_stmt():
    return (
        select(Doctor, Service)
        .join(Service, _visible_consultation_join())
        .where(Doctor.is_active.is_(True))
        .options(selectinload(Doctor.specialty))
    )


async def list_doctors(session: AsyncSession, specialty_id: int | None) -> list[DoctorOut]:
    stmt = _bookable_doctors_stmt().order_by(Doctor.last_name, Doctor.first_name)
    if specialty_id is not None:
        stmt = stmt.where(Doctor.specialty_id == specialty_id)
    rows = (await session.execute(stmt)).all()
    return [_doctor_out(doctor, service) for doctor, service in rows]


async def get_doctor(session: AsyncSession, doctor_id: int) -> DoctorDetailOut:
    row = (await session.execute(_bookable_doctors_stmt().where(Doctor.id == doctor_id))).first()
    if row is None:
        raise NotFoundError("doctor_not_found", "Врач не найден")
    return _doctor_out(row.Doctor, row.Service, detail=True)


def _resolve_period(date_from: date | None, date_to: date | None) -> tuple[date, date]:
    today = _clinic_now().date()
    start = max(date_from or today, today)
    end = date_to or start + timedelta(days=DEFAULT_PERIOD_DAYS)
    if end < start:
        raise BadRequestError("invalid_period", "Дата окончания раньше даты начала")
    if (end - start).days > MAX_PERIOD_DAYS:
        raise BadRequestError("period_too_long", "Период не может быть длиннее 31 дня")
    return start, end


async def _free_slots(
    session: AsyncSession, condition: ColumnElement[bool], date_from: date | None, date_to: date | None
) -> list[SlotOut]:
    start, end = _resolve_period(date_from, date_to)
    now = _clinic_now()
    stmt = (
        select(Schedule)
        .where(
            condition,
            Schedule.status == SlotStatus.FREE,
            Schedule.work_date.between(start, end),
            # Сегодняшние слоты — только те, что ещё не начались.
            or_(Schedule.work_date > now.date(), Schedule.start_time > now.time()),
        )
        .order_by(Schedule.work_date, Schedule.start_time)
    )
    rows = (await session.scalars(stmt)).all()
    return [SlotOut.model_validate(r) for r in rows]


async def doctor_slots(
    session: AsyncSession, doctor_id: int, date_from: date | None, date_to: date | None
) -> list[SlotOut]:
    await get_doctor(session, doctor_id)
    return await _free_slots(session, Schedule.doctor_id == doctor_id, date_from, date_to)


async def service_slots(
    session: AsyncSession, service_id: int, date_from: date | None, date_to: date | None
) -> list[SlotOut]:
    service = await session.get(Service, service_id)
    if service is None or not service.is_visible:
        raise NotFoundError("service_not_found", "Услуга не найдена")
    if service.category == ServiceCategory.CONSULTATION:
        raise BadRequestError("service_requires_doctor", "На приём записываются через выбор врача")
    return await _free_slots(session, Schedule.doctor_id.is_(None), date_from, date_to)
