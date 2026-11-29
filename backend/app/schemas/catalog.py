from datetime import date, time
from decimal import Decimal

from pydantic import BaseModel, ConfigDict

from app.models.enums import ServiceCategory


class SpecialtyOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class ServiceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    category: ServiceCategory
    specialty_id: int | None
    name: str
    description: str | None
    price: Decimal
    duration_minutes: int
    preparation: str | None


class DoctorOut(BaseModel):
    id: int
    last_name: str
    first_name: str
    middle_name: str | None
    specialty: SpecialtyOut
    experience_years: int | None
    cabinet: str | None
    consultation_service_id: int
    consultation_price: Decimal


class DoctorDetailOut(DoctorOut):
    education: str | None


class SlotOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    work_date: date
    start_time: time
    end_time: time
    cabinet: str


class ClinicOut(BaseModel):
    name: str
    address: str
    phone: str
    email: str
    working_hours: str
