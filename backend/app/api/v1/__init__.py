from fastapi import APIRouter

from app.api.v1 import (
    admin_appointments,
    admin_directory,
    admin_schedule,
    auth,
    catalog,
    doctor_appointments,
    documents,
    patient_appointments,
)

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(catalog.router)
api_router.include_router(patient_appointments.router)
api_router.include_router(documents.patient_router)
api_router.include_router(doctor_appointments.router)
api_router.include_router(documents.doctor_router)
api_router.include_router(admin_appointments.router)
api_router.include_router(admin_schedule.router)
api_router.include_router(admin_directory.router)
api_router.include_router(documents.admin_router)
