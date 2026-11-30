from fastapi import APIRouter, Depends, status

from app.api.deps import CurrentAdmin, PaginationDep, SessionDep, require_role
from app.models import ServiceCategory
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
    PasswordSetIn,
    PatientCreateIn,
    PatientUpdateIn,
    ServiceCreateIn,
    ServiceUpdateIn,
    SpecialtyIn,
)
from app.services import admin_directory as svc

router = APIRouter(prefix="/admin", dependencies=[Depends(require_role("admin"))])

# ---------- Специальности ----------


@router.get("/specialties", response_model=list[AdminSpecialtyOut], tags=["Админ: прайс"])
async def list_specialties(session: SessionDep) -> list[AdminSpecialtyOut]:
    return await svc.list_specialties(session)


@router.post("/specialties", response_model=AdminSpecialtyOut, status_code=status.HTTP_201_CREATED, tags=["Админ: прайс"])
async def create_specialty(data: SpecialtyIn, session: SessionDep) -> AdminSpecialtyOut:
    return await svc.create_specialty(session, data)


@router.patch("/specialties/{specialty_id}", response_model=AdminSpecialtyOut, tags=["Админ: прайс"])
async def rename_specialty(specialty_id: int, data: SpecialtyIn, session: SessionDep) -> AdminSpecialtyOut:
    return await svc.rename_specialty(session, specialty_id, data)


@router.delete("/specialties/{specialty_id}", status_code=status.HTTP_204_NO_CONTENT, tags=["Админ: прайс"])
async def delete_specialty(specialty_id: int, session: SessionDep) -> None:
    await svc.delete_specialty(session, specialty_id)


# ---------- Услуги ----------


@router.get("/services", response_model=list[AdminServiceOut], tags=["Админ: прайс"])
async def list_services(session: SessionDep, category: ServiceCategory | None = None) -> list[AdminServiceOut]:
    return await svc.list_services(session, category)


@router.get("/services/{service_id}", response_model=AdminServiceOut, tags=["Админ: прайс"])
async def get_service(service_id: int, session: SessionDep) -> AdminServiceOut:
    return await svc.get_service(session, service_id)


@router.post("/services", response_model=AdminServiceOut, status_code=status.HTTP_201_CREATED, tags=["Админ: прайс"])
async def create_service(data: ServiceCreateIn, session: SessionDep) -> AdminServiceOut:
    return await svc.create_service(session, data)


@router.patch("/services/{service_id}", response_model=AdminServiceOut, tags=["Админ: прайс"])
async def update_service(service_id: int, data: ServiceUpdateIn, session: SessionDep) -> AdminServiceOut:
    return await svc.update_service(session, service_id, data)


# ---------- Врачи ----------


@router.get("/doctors", response_model=AdminDoctorPage, tags=["Админ: врачи"])
async def list_doctors(
    session: SessionDep,
    pagination: PaginationDep,
    search: str | None = None,
    specialty_id: int | None = None,
    include_inactive: bool = False,
) -> AdminDoctorPage:
    return await svc.list_doctors(session, pagination.limit, pagination.offset, search, specialty_id, include_inactive)


@router.get("/doctors/{doctor_id}", response_model=AdminDoctorOut, tags=["Админ: врачи"])
async def get_doctor(doctor_id: int, session: SessionDep) -> AdminDoctorOut:
    return await svc.get_doctor(session, doctor_id)


@router.post("/doctors", response_model=AdminDoctorOut, status_code=status.HTTP_201_CREATED, tags=["Админ: врачи"])
async def create_doctor(data: DoctorCreateIn, session: SessionDep) -> AdminDoctorOut:
    return await svc.create_doctor(session, data)


@router.patch("/doctors/{doctor_id}", response_model=AdminDoctorOut, tags=["Админ: врачи"])
async def update_doctor(doctor_id: int, data: DoctorUpdateIn, session: SessionDep) -> AdminDoctorOut:
    return await svc.update_doctor(session, doctor_id, data)


@router.post("/doctors/{doctor_id}/password", status_code=status.HTTP_204_NO_CONTENT, tags=["Админ: врачи"])
async def set_doctor_password(doctor_id: int, data: PasswordSetIn, session: SessionDep) -> None:
    await svc.set_doctor_password(session, doctor_id, data.password)


@router.post("/doctors/{doctor_id}/deactivate", response_model=AdminDoctorOut, tags=["Админ: врачи"])
async def deactivate_doctor(doctor_id: int, session: SessionDep) -> AdminDoctorOut:
    return await svc.deactivate_doctor(session, doctor_id)


@router.post("/doctors/{doctor_id}/activate", response_model=AdminDoctorOut, tags=["Админ: врачи"])
async def activate_doctor(doctor_id: int, session: SessionDep) -> AdminDoctorOut:
    return await svc.activate_doctor(session, doctor_id)


# ---------- Администраторы ----------


@router.get("/administrators", response_model=list[AdminOut], tags=["Админ: администраторы"])
async def list_admins(session: SessionDep, include_inactive: bool = False) -> list[AdminOut]:
    return await svc.list_admins(session, include_inactive)


@router.get("/administrators/{admin_id}", response_model=AdminOut, tags=["Админ: администраторы"])
async def get_admin(admin_id: int, session: SessionDep) -> AdminOut:
    return await svc.get_admin(session, admin_id)


@router.post("/administrators", response_model=AdminOut, status_code=status.HTTP_201_CREATED, tags=["Админ: администраторы"])
async def create_admin(data: AdminCreateIn, session: SessionDep) -> AdminOut:
    return await svc.create_admin(session, data)


@router.patch("/administrators/{admin_id}", response_model=AdminOut, tags=["Админ: администраторы"])
async def update_admin(admin_id: int, data: AdminUpdateIn, session: SessionDep) -> AdminOut:
    return await svc.update_admin(session, admin_id, data)


@router.post("/administrators/{admin_id}/password", status_code=status.HTTP_204_NO_CONTENT, tags=["Админ: администраторы"])
async def set_admin_password(admin_id: int, data: PasswordSetIn, session: SessionDep) -> None:
    await svc.set_admin_password(session, admin_id, data.password)


@router.post("/administrators/{admin_id}/deactivate", response_model=AdminOut, tags=["Админ: администраторы"])
async def deactivate_admin(admin_id: int, current: CurrentAdmin, session: SessionDep) -> AdminOut:
    return await svc.set_admin_active(session, admin_id, False, current.id)


@router.post("/administrators/{admin_id}/activate", response_model=AdminOut, tags=["Админ: администраторы"])
async def activate_admin(admin_id: int, current: CurrentAdmin, session: SessionDep) -> AdminOut:
    return await svc.set_admin_active(session, admin_id, True, current.id)


# ---------- Пациенты ----------


@router.get("/patients", response_model=AdminPatientPage, tags=["Админ: пациенты"])
async def list_patients(session: SessionDep, pagination: PaginationDep, search: str | None = None) -> AdminPatientPage:
    return await svc.list_patients(session, pagination.limit, pagination.offset, search)


@router.get("/patients/{patient_id}", response_model=AdminPatientOut, tags=["Админ: пациенты"])
async def get_patient(patient_id: int, session: SessionDep) -> AdminPatientOut:
    return await svc.get_patient(session, patient_id)


@router.post("/patients", response_model=AdminPatientOut, status_code=status.HTTP_201_CREATED, tags=["Админ: пациенты"])
async def create_patient(data: PatientCreateIn, session: SessionDep) -> AdminPatientOut:
    return await svc.create_patient(session, data)


@router.patch("/patients/{patient_id}", response_model=AdminPatientOut, tags=["Админ: пациенты"])
async def update_patient(patient_id: int, data: PatientUpdateIn, session: SessionDep) -> AdminPatientOut:
    return await svc.update_patient(session, patient_id, data)
