from datetime import date, datetime, time
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

from app.models import AnalysisStatus, AppointmentStatus

DocumentKind = Literal["analyses", "sick-leaves", "certificates", "prescriptions"]


def _strip_optional(value: str | None) -> str | None:
    return (value or "").strip() or None


class DocDoctor(BaseModel):
    id: int
    last_name: str
    first_name: str
    middle_name: str | None
    specialty: str


class AnalysisOut(BaseModel):
    id: int
    name: str
    analysis_date: date
    status: AnalysisStatus
    result: str | None
    comment: str | None
    has_file: bool
    appointment_id: int | None
    doctor: DocDoctor | None


class SickLeaveOut(BaseModel):
    id: int
    number: str | None
    start_date: date
    end_date: date
    diagnosis: str | None
    status: Literal["open", "closed"]
    has_file: bool
    doctor: DocDoctor | None


class CertificateOut(BaseModel):
    id: int
    type: str
    issue_date: date
    valid_until: date | None
    description: str | None
    status: Literal["active", "expired"]
    has_file: bool
    doctor: DocDoctor | None


class DocPrescriptionOut(BaseModel):
    id: int
    appointment_id: int
    medicine: str
    dosage: str | None
    instructions: str | None
    prescription_date: date
    valid_until: date | None
    status: Literal["active", "expired"]
    has_file: bool
    doctor: DocDoctor | None


class VisitOut(BaseModel):
    appointment_id: int
    work_date: date
    start_time: time
    service: str
    status: AppointmentStatus
    conclusion: str | None
    doctor: DocDoctor | None


class CardPatient(BaseModel):
    id: int
    medical_card_number: str
    last_name: str
    first_name: str
    middle_name: str | None
    birth_date: date | None
    age: int | None
    phone: str | None
    email: str | None


class PatientCardOut(BaseModel):
    patient: CardPatient
    visits: list[VisitOut]
    analyses: list[AnalysisOut]
    sick_leaves: list[SickLeaveOut]
    certificates: list[CertificateOut]
    prescriptions: list[DocPrescriptionOut]


class SickLeaveIn(BaseModel):
    number: str | None = Field(default=None, max_length=50)
    start_date: date
    end_date: date
    diagnosis: str | None = Field(default=None, max_length=255)

    _strip = field_validator("number", "diagnosis")(_strip_optional)

    @model_validator(mode="after")
    def _check_dates(self) -> "SickLeaveIn":
        if self.end_date < self.start_date:
            raise ValueError("Дата окончания раньше даты начала")
        return self


class CertificateIn(BaseModel):
    type: str = Field(min_length=1, max_length=255)
    issue_date: date
    valid_until: date | None = None
    description: str | None = None

    _strip = field_validator("description")(_strip_optional)

    @model_validator(mode="after")
    def _check_dates(self) -> "CertificateIn":
        self.type = self.type.strip()
        if not self.type:
            raise ValueError("Укажите тип справки")
        if self.valid_until is not None and self.valid_until < self.issue_date:
            raise ValueError("Срок действия раньше даты выдачи")
        return self


class AnalysisIn(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    analysis_date: date
    result: str | None = None
    comment: str | None = None

    _strip = field_validator("result", "comment")(_strip_optional)

    @field_validator("name")
    @classmethod
    def _name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Укажите название анализа")
        return value


class AnalysisUpdateIn(BaseModel):
    result: str | None = None
    comment: str | None = None

    _strip = field_validator("result", "comment")(_strip_optional)


class UploadedOut(BaseModel):
    kind: DocumentKind
    id: int
    has_file: bool
    uploaded_at: datetime
