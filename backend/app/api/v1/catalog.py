from datetime import date

from fastapi import APIRouter, Depends

from app.api.deps import SessionDep, get_current_user
from app.models import ServiceCategory
from app.schemas.catalog import (
    ClinicOut,
    DoctorDetailOut,
    DoctorOut,
    ServiceOut,
    SlotOut,
    SpecialtyOut,
)
from app.services import catalog

router = APIRouter(tags=["Справочники"])

_auth = [Depends(get_current_user)]


@router.get("/clinic", response_model=ClinicOut)
async def get_clinic() -> ClinicOut:
    return catalog.get_clinic()


@router.get("/specialties", response_model=list[SpecialtyOut], dependencies=_auth)
async def list_specialties(session: SessionDep) -> list[SpecialtyOut]:
    return await catalog.list_specialties(session)


@router.get("/services", response_model=list[ServiceOut], dependencies=_auth)
async def list_services(session: SessionDep, category: ServiceCategory | None = None):
    return await catalog.list_services(session, category)


@router.get("/doctors", response_model=list[DoctorOut], dependencies=_auth)
async def list_doctors(session: SessionDep, specialty_id: int | None = None) -> list[DoctorOut]:
    return await catalog.list_doctors(session, specialty_id)


@router.get("/doctors/{doctor_id}", response_model=DoctorDetailOut, dependencies=_auth)
async def get_doctor(doctor_id: int, session: SessionDep) -> DoctorDetailOut:
    return await catalog.get_doctor(session, doctor_id)


@router.get("/doctors/{doctor_id}/slots", response_model=list[SlotOut], dependencies=_auth)
async def doctor_slots(
    doctor_id: int,
    session: SessionDep,
    date_from: date | None = None,
    date_to: date | None = None,
) -> list[SlotOut]:
    return await catalog.doctor_slots(session, doctor_id, date_from, date_to)


@router.get("/services/{service_id}/slots", response_model=list[SlotOut], dependencies=_auth)
async def service_slots(
    service_id: int,
    session: SessionDep,
    date_from: date | None = None,
    date_to: date | None = None,
) -> list[SlotOut]:
    return await catalog.service_slots(session, service_id, date_from, date_to)
