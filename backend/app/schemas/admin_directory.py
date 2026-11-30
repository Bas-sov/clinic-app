from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.core.contacts import normalize_email, normalize_phone
from app.core.security import PASSWORD_MIN_LENGTH
from app.models import ServiceCategory


def _strip_required(value: str | None) -> str:
    if value is None:
        raise ValueError("Поле не может быть пустым")
    value = value.strip()
    if not value:
        raise ValueError("Поле не может быть пустым")
    return value


def _strip_optional(value: str | None) -> str | None:
    return (value or "").strip() or None


def _phone(value: str | None) -> str | None:
    return None if value is None or not value.strip() else normalize_phone(value)


def _email(value: str | None) -> str | None:
    return None if value is None or not value.strip() else normalize_email(value)


class _Orm(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class PasswordSetIn(BaseModel):
    password: str = Field(min_length=PASSWORD_MIN_LENGTH, max_length=128)


# ---------- Специальности ----------


class AdminSpecialtyOut(_Orm):
    id: int
    name: str


class SpecialtyIn(BaseModel):
    name: str = Field(min_length=1, max_length=100)

    _strip = field_validator("name")(_strip_required)


# ---------- Врачи ----------


class AdminDoctorOut(BaseModel):
    id: int
    last_name: str
    first_name: str
    middle_name: str | None
    specialty: AdminSpecialtyOut
    phone: str
    email: str
    experience_years: int | None
    cabinet: str | None
    education: str | None
    is_active: bool


class DoctorUpdateIn(BaseModel):
    last_name: str | None = Field(default=None, max_length=100)
    first_name: str | None = Field(default=None, max_length=100)
    middle_name: str | None = Field(default=None, max_length=100)
    specialty_id: int | None = None
    phone: str | None = Field(default=None, max_length=20)
    email: str | None = Field(default=None, max_length=255)
    experience_years: int | None = Field(default=None, ge=0, le=70)
    cabinet: str | None = Field(default=None, max_length=20)
    education: str | None = None

    _names = field_validator("last_name", "first_name")(_strip_required)
    _optional = field_validator("middle_name", "cabinet", "education")(_strip_optional)
    _phone = field_validator("phone")(_phone)
    _email = field_validator("email")(_email)


class DoctorCreateIn(DoctorUpdateIn):
    last_name: str = Field(max_length=100)
    first_name: str = Field(max_length=100)
    specialty_id: int
    phone: str = Field(max_length=20)
    email: str = Field(max_length=255)
    password: str = Field(min_length=PASSWORD_MIN_LENGTH, max_length=128)


class AdminDoctorPage(BaseModel):
    items: list[AdminDoctorOut]
    total: int


# ---------- Администраторы ----------


class AdminOut(_Orm):
    id: int
    last_name: str
    first_name: str
    phone: str
    email: str
    is_active: bool


class AdminUpdateIn(BaseModel):
    last_name: str | None = Field(default=None, max_length=100)
    first_name: str | None = Field(default=None, max_length=100)
    phone: str | None = Field(default=None, max_length=20)
    email: str | None = Field(default=None, max_length=255)

    _names = field_validator("last_name", "first_name")(_strip_required)
    _phone = field_validator("phone")(_phone)
    _email = field_validator("email")(_email)


class AdminCreateIn(AdminUpdateIn):
    last_name: str = Field(max_length=100)
    first_name: str = Field(max_length=100)
    phone: str = Field(max_length=20)
    email: str = Field(max_length=255)
    password: str = Field(min_length=PASSWORD_MIN_LENGTH, max_length=128)


# ---------- Услуги ----------


class AdminServiceOut(_Orm):
    id: int
    category: ServiceCategory
    specialty_id: int | None
    name: str
    description: str | None
    price: Decimal
    duration_minutes: int
    preparation: str | None
    is_visible: bool


class ServiceUpdateIn(BaseModel):
    name: str | None = Field(default=None, max_length=255)
    description: str | None = None
    price: Decimal | None = Field(default=None, gt=0, max_digits=10, decimal_places=2)
    duration_minutes: int | None = Field(default=None, ge=5, le=480)
    preparation: str | None = None
    is_visible: bool | None = None

    _name = field_validator("name")(_strip_required)
    _optional = field_validator("description", "preparation")(_strip_optional)


class ServiceCreateIn(ServiceUpdateIn):
    category: ServiceCategory
    specialty_id: int | None = None
    name: str = Field(max_length=255)
    price: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    duration_minutes: int = Field(ge=5, le=480)
    is_visible: bool = True

    @model_validator(mode="after")
    def _check_specialty(self) -> "ServiceCreateIn":
        if (self.category == ServiceCategory.CONSULTATION) != (self.specialty_id is not None):
            raise ValueError("Специальность указывается только для приёма врача, и для него она обязательна")
        return self


# ---------- Пациенты ----------


class AdminPatientOut(BaseModel):
    id: int
    medical_card_number: str
    last_name: str
    first_name: str
    middle_name: str | None
    birth_date: date | None
    phone: str | None
    email: str | None
    created_at: datetime


class AdminPatientPage(BaseModel):
    items: list[AdminPatientOut]
    total: int


class PatientUpdateIn(BaseModel):
    last_name: str | None = Field(default=None, max_length=100)
    first_name: str | None = Field(default=None, max_length=100)
    middle_name: str | None = Field(default=None, max_length=100)
    birth_date: date | None = None
    phone: str | None = Field(default=None, max_length=20)
    email: str | None = Field(default=None, max_length=255)

    _names = field_validator("last_name", "first_name")(_strip_required)
    _optional = field_validator("middle_name")(_strip_optional)
    _phone = field_validator("phone")(_phone)
    _email = field_validator("email")(_email)

    @field_validator("birth_date")
    @classmethod
    def _check_birth_date(cls, value: date | None) -> date | None:
        if value is not None and (value > date.today() or value.year < 1900):
            raise ValueError("Неверная дата рождения")
        return value


class PatientCreateIn(PatientUpdateIn):
    last_name: str = Field(max_length=100)
    first_name: str = Field(max_length=100)

    @model_validator(mode="after")
    def _check_contact(self) -> "PatientCreateIn":
        if self.phone is None and self.email is None:
            raise ValueError("Укажите телефон или email")
        return self
