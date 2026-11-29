import logging
import uuid
from datetime import UTC, date, datetime
from pathlib import Path

from fastapi import UploadFile
from sqlalchemy import exists, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import get_settings
from app.core.errors import BadRequestError, NotFoundError
from app.models import (
    Analysis,
    AnalysisStatus,
    Appointment,
    Certificate,
    Doctor,
    Patient,
    Prescription,
    Schedule,
    SickLeave,
)
from app.schemas.documents import (
    AnalysisIn,
    AnalysisOut,
    AnalysisUpdateIn,
    CardPatient,
    CertificateIn,
    CertificateOut,
    DocDoctor,
    DocPrescriptionOut,
    DocumentKind,
    PatientCardOut,
    SickLeaveIn,
    SickLeaveOut,
    UploadedOut,
    VisitOut,
)

logger = logging.getLogger(__name__)

MAX_FILE_BYTES = 10 * 1024 * 1024
MODEL_BY_KIND = {
    "analyses": Analysis,
    "sick-leaves": SickLeave,
    "certificates": Certificate,
    "prescriptions": Prescription,
}


def _today() -> date:
    return datetime.now(get_settings().clinic_tz).date()


# ---------- Сборка ответов ----------


def _doctor(doctor: Doctor | None) -> DocDoctor | None:
    if doctor is None:
        return None
    return DocDoctor(
        id=doctor.id,
        last_name=doctor.last_name,
        first_name=doctor.first_name,
        middle_name=doctor.middle_name,
        specialty=doctor.specialty.name,
    )


def _analysis_out(a: Analysis) -> AnalysisOut:
    return AnalysisOut(
        id=a.id,
        name=a.name,
        analysis_date=a.analysis_date,
        status=a.status,
        result=a.result,
        comment=a.comment,
        has_file=a.file_path is not None,
        appointment_id=a.appointment_id,
        doctor=_doctor(a.doctor),
    )


def _sick_leave_out(s: SickLeave, today: date) -> SickLeaveOut:
    return SickLeaveOut(
        id=s.id,
        number=s.number,
        start_date=s.start_date,
        end_date=s.end_date,
        diagnosis=s.diagnosis,
        status="closed" if s.end_date < today else "open",
        has_file=s.file_path is not None,
        doctor=_doctor(s.doctor),
    )


def _certificate_out(c: Certificate, today: date) -> CertificateOut:
    return CertificateOut(
        id=c.id,
        type=c.type,
        issue_date=c.issue_date,
        valid_until=c.valid_until,
        description=c.description,
        status="expired" if c.valid_until is not None and c.valid_until < today else "active",
        has_file=c.file_path is not None,
        doctor=_doctor(c.doctor),
    )


def _prescription_out(p: Prescription, today: date) -> DocPrescriptionOut:
    return DocPrescriptionOut(
        id=p.id,
        appointment_id=p.appointment_id,
        medicine=p.medicine,
        dosage=p.dosage,
        instructions=p.instructions,
        prescription_date=p.prescription_date,
        valid_until=p.valid_until,
        status="expired" if p.valid_until is not None and p.valid_until < today else "active",
        has_file=p.file_path is not None,
        doctor=_doctor(p.appointment.schedule.doctor),
    )


async def _analyses(session: AsyncSession, patient_id: int) -> list[AnalysisOut]:
    rows = await session.scalars(
        select(Analysis)
        .where(Analysis.patient_id == patient_id)
        .options(selectinload(Analysis.doctor).selectinload(Doctor.specialty))
        .order_by(Analysis.analysis_date.desc(), Analysis.id.desc())
    )
    return [_analysis_out(a) for a in rows]


async def _sick_leaves(session: AsyncSession, patient_id: int) -> list[SickLeaveOut]:
    today = _today()
    rows = await session.scalars(
        select(SickLeave)
        .where(SickLeave.patient_id == patient_id)
        .options(selectinload(SickLeave.doctor).selectinload(Doctor.specialty))
        .order_by(SickLeave.start_date.desc(), SickLeave.id.desc())
    )
    return [_sick_leave_out(s, today) for s in rows]


async def _certificates(session: AsyncSession, patient_id: int) -> list[CertificateOut]:
    today = _today()
    rows = await session.scalars(
        select(Certificate)
        .where(Certificate.patient_id == patient_id)
        .options(selectinload(Certificate.doctor).selectinload(Doctor.specialty))
        .order_by(Certificate.issue_date.desc(), Certificate.id.desc())
    )
    return [_certificate_out(c, today) for c in rows]


async def _prescriptions(session: AsyncSession, patient_id: int) -> list[DocPrescriptionOut]:
    today = _today()
    rows = await session.scalars(
        select(Prescription)
        .join(Appointment, Appointment.id == Prescription.appointment_id)
        .where(Appointment.patient_id == patient_id)
        .options(
            selectinload(Prescription.appointment)
            .selectinload(Appointment.schedule)
            .selectinload(Schedule.doctor)
            .selectinload(Doctor.specialty)
        )
        .order_by(Prescription.prescription_date.desc(), Prescription.id.desc())
    )
    return [_prescription_out(p, today) for p in rows]


async def _visits(session: AsyncSession, patient_id: int) -> list[VisitOut]:
    rows = await session.scalars(
        select(Appointment)
        .join(Schedule, Schedule.id == Appointment.schedule_id)
        .where(Appointment.patient_id == patient_id)
        .options(
            selectinload(Appointment.service),
            selectinload(Appointment.schedule).selectinload(Schedule.doctor).selectinload(Doctor.specialty),
        )
        .order_by(Schedule.work_date.desc(), Schedule.start_time.desc())
    )
    return [
        VisitOut(
            appointment_id=a.id,
            work_date=a.schedule.work_date,
            start_time=a.schedule.start_time,
            service=a.service.name,
            status=a.status,
            conclusion=a.conclusion,
            doctor=_doctor(a.schedule.doctor),
        )
        for a in rows
    ]


# ---------- Доступ ----------


async def _doctor_sees_patient(session: AsyncSession, doctor_id: int, patient_id: int) -> bool:
    return bool(
        await session.scalar(
            select(
                exists()
                .where(Appointment.schedule_id == Schedule.id)
                .where(Appointment.patient_id == patient_id, Schedule.doctor_id == doctor_id)
            )
        )
    )


async def _get_patient(session: AsyncSession, patient_id: int, doctor_id: int | None) -> Patient:
    patient = await session.get(Patient, patient_id)
    # Врачу чужой пациент виден как несуществующий — медицинская тайна.
    if patient is None or (doctor_id is not None and not await _doctor_sees_patient(session, doctor_id, patient_id)):
        raise NotFoundError("patient_not_found", "Пациент не найден")
    return patient


async def _document_patient_id(session: AsyncSession, kind: DocumentKind, doc) -> int:
    if kind == "prescriptions":
        return await session.scalar(select(Appointment.patient_id).where(Appointment.id == doc.appointment_id))
    return doc.patient_id


async def _get_document(
    session: AsyncSession,
    kind: DocumentKind,
    doc_id: int,
    *,
    patient_id: int | None = None,
    doctor_id: int | None = None,
):
    doc = await session.get(MODEL_BY_KIND[kind], doc_id)
    owner = None if doc is None else await _document_patient_id(session, kind, doc)
    if (
        doc is None
        or (patient_id is not None and owner != patient_id)
        or (doctor_id is not None and not await _doctor_sees_patient(session, doctor_id, owner))
    ):
        raise NotFoundError("document_not_found", "Документ не найден")
    return doc


# ---------- Чтение ----------


async def patient_documents(session: AsyncSession, kind: DocumentKind, patient_id: int) -> list:
    loader = {
        "analyses": _analyses,
        "sick-leaves": _sick_leaves,
        "certificates": _certificates,
        "prescriptions": _prescriptions,
    }[kind]
    return await loader(session, patient_id)


async def patient_card(session: AsyncSession, patient_id: int, doctor_id: int | None) -> PatientCardOut:
    p = await _get_patient(session, patient_id, doctor_id)
    today = _today()
    age = None
    if p.birth_date is not None:
        age = today.year - p.birth_date.year - ((today.month, today.day) < (p.birth_date.month, p.birth_date.day))
    return PatientCardOut(
        patient=CardPatient(
            id=p.id,
            medical_card_number=f"{p.id:05d}",
            last_name=p.last_name,
            first_name=p.first_name,
            middle_name=p.middle_name,
            birth_date=p.birth_date,
            age=age,
            phone=p.phone,
            email=p.email,
        ),
        visits=await _visits(session, p.id),
        analyses=await _analyses(session, p.id),
        sick_leaves=await _sick_leaves(session, p.id),
        certificates=await _certificates(session, p.id),
        prescriptions=await _prescriptions(session, p.id),
    )


# ---------- Создание и правка ----------


async def _reload(session: AsyncSession, model, doc_id: int):
    return await session.scalar(
        select(model)
        .where(model.id == doc_id)
        .options(selectinload(model.doctor).selectinload(Doctor.specialty))
        .execution_options(populate_existing=True)
    )


async def create_sick_leave(
    session: AsyncSession, patient_id: int, data: SickLeaveIn, doctor_id: int | None
) -> SickLeaveOut:
    await _get_patient(session, patient_id, doctor_id)
    if data.number is not None and await session.scalar(select(SickLeave.id).where(SickLeave.number == data.number)):
        raise BadRequestError("number_taken", "Больничный с таким номером уже есть")
    doc = SickLeave(patient_id=patient_id, doctor_id=doctor_id, **data.model_dump())
    session.add(doc)
    await session.commit()
    return _sick_leave_out(await _reload(session, SickLeave, doc.id), _today())


async def create_certificate(
    session: AsyncSession, patient_id: int, data: CertificateIn, doctor_id: int | None
) -> CertificateOut:
    await _get_patient(session, patient_id, doctor_id)
    doc = Certificate(patient_id=patient_id, doctor_id=doctor_id, **data.model_dump())
    session.add(doc)
    await session.commit()
    return _certificate_out(await _reload(session, Certificate, doc.id), _today())


async def create_analysis(
    session: AsyncSession, patient_id: int, data: AnalysisIn, doctor_id: int | None
) -> AnalysisOut:
    await _get_patient(session, patient_id, doctor_id)
    if data.analysis_date > _today():
        raise BadRequestError("date_in_future", "Дата анализа не может быть в будущем")
    doc = Analysis(
        patient_id=patient_id,
        doctor_id=doctor_id,
        status=AnalysisStatus.READY if data.result else AnalysisStatus.PROCESSING,
        **data.model_dump(),
    )
    session.add(doc)
    await session.commit()
    return _analysis_out(await _reload(session, Analysis, doc.id))


async def update_analysis(
    session: AsyncSession, analysis_id: int, data: AnalysisUpdateIn, doctor_id: int | None
) -> AnalysisOut:
    doc = await _get_document(session, "analyses", analysis_id, doctor_id=doctor_id)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(doc, field, value)
    doc.status = AnalysisStatus.READY if (doc.result or doc.file_path) else AnalysisStatus.PROCESSING
    await session.commit()
    return _analysis_out(await _reload(session, Analysis, doc.id))


# ---------- Файлы ----------


def _upload_root() -> Path:
    return get_settings().upload_dir.resolve()


def _abs_path(relative: str) -> Path:
    path = (_upload_root() / relative).resolve()
    # Защита от путей вида ../../ — файл обязан лежать внутри uploads.
    if _upload_root() not in path.parents:
        raise NotFoundError("file_not_found", "Файл не найден")
    return path


async def _read_pdf(upload: UploadFile) -> bytes:
    content = await upload.read(MAX_FILE_BYTES + 1)
    if len(content) > MAX_FILE_BYTES:
        raise BadRequestError("file_too_large", "Файл больше 10 МБ")
    if not content.startswith(b"%PDF"):
        raise BadRequestError("not_pdf", "Можно загрузить только PDF-файл")
    return content


async def upload_file(
    session: AsyncSession, kind: DocumentKind, doc_id: int, upload: UploadFile, doctor_id: int | None
) -> UploadedOut:
    doc = await _get_document(session, kind, doc_id, doctor_id=doctor_id)
    content = await _read_pdf(upload)

    relative = f"{kind}/{uuid.uuid4().hex}.pdf"
    target = _abs_path(relative)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(content)

    old = doc.file_path
    doc.file_path = relative
    if kind == "analyses":
        doc.status = AnalysisStatus.READY
    try:
        await session.commit()
    except Exception:
        target.unlink(missing_ok=True)
        raise
    if old:
        try:
            _abs_path(old).unlink(missing_ok=True)
        except Exception:
            logger.warning("Не удалось удалить старый файл %s", old)
    return UploadedOut(kind=kind, id=doc.id, has_file=True, uploaded_at=datetime.now(UTC))


async def file_path_for_download(
    session: AsyncSession,
    kind: DocumentKind,
    doc_id: int,
    *,
    patient_id: int | None = None,
    doctor_id: int | None = None,
) -> Path:
    doc = await _get_document(session, kind, doc_id, patient_id=patient_id, doctor_id=doctor_id)
    if not doc.file_path:
        raise NotFoundError("file_not_found", "У документа нет файла")
    path = _abs_path(doc.file_path)
    if not path.is_file():
        raise NotFoundError("file_not_found", "Файл не найден")
    return path
