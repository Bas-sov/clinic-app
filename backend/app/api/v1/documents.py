from fastapi import APIRouter, Depends, UploadFile, status
from fastapi.responses import FileResponse

from app.api.deps import CurrentDoctor, CurrentPatient, SessionDep, require_role
from app.schemas.documents import (
    AnalysisIn,
    AnalysisOut,
    AnalysisUpdateIn,
    CertificateIn,
    CertificateOut,
    DocPrescriptionOut,
    DocumentKind,
    PatientCardOut,
    SickLeaveIn,
    SickLeaveOut,
    UploadedOut,
)
from app.services import documents as svc


def _pdf(path, kind: str, doc_id: int) -> FileResponse:
    return FileResponse(path, media_type="application/pdf", filename=f"{kind}-{doc_id}.pdf")


# ---------- Пациент: своя медкарта ----------

patient_router = APIRouter(prefix="/patient", tags=["Пациент: медкарта"])


@patient_router.get("/analyses", response_model=list[AnalysisOut])
async def my_analyses(patient: CurrentPatient, session: SessionDep) -> list[AnalysisOut]:
    return await svc.patient_documents(session, "analyses", patient.id)


@patient_router.get("/sick-leaves", response_model=list[SickLeaveOut])
async def my_sick_leaves(patient: CurrentPatient, session: SessionDep) -> list[SickLeaveOut]:
    return await svc.patient_documents(session, "sick-leaves", patient.id)


@patient_router.get("/certificates", response_model=list[CertificateOut])
async def my_certificates(patient: CurrentPatient, session: SessionDep) -> list[CertificateOut]:
    return await svc.patient_documents(session, "certificates", patient.id)


@patient_router.get("/prescriptions", response_model=list[DocPrescriptionOut])
async def my_prescriptions(patient: CurrentPatient, session: SessionDep) -> list[DocPrescriptionOut]:
    return await svc.patient_documents(session, "prescriptions", patient.id)


@patient_router.get("/{kind}/{doc_id}/file", response_class=FileResponse)
async def my_file(kind: DocumentKind, doc_id: int, patient: CurrentPatient, session: SessionDep) -> FileResponse:
    path = await svc.file_path_for_download(session, kind, doc_id, patient_id=patient.id)
    return _pdf(path, kind, doc_id)


# ---------- Врач: медкарты своих пациентов ----------

doctor_router = APIRouter(prefix="/doctor", tags=["Врач: медкарта"])


@doctor_router.get("/patients/{patient_id}/card", response_model=PatientCardOut)
async def doctor_card(patient_id: int, doctor: CurrentDoctor, session: SessionDep) -> PatientCardOut:
    return await svc.patient_card(session, patient_id, doctor.id)


@doctor_router.post("/patients/{patient_id}/sick-leaves", response_model=SickLeaveOut, status_code=status.HTTP_201_CREATED)
async def doctor_sick_leave(patient_id: int, data: SickLeaveIn, doctor: CurrentDoctor, session: SessionDep) -> SickLeaveOut:
    return await svc.create_sick_leave(session, patient_id, data, doctor.id)


@doctor_router.post("/patients/{patient_id}/certificates", response_model=CertificateOut, status_code=status.HTTP_201_CREATED)
async def doctor_certificate(patient_id: int, data: CertificateIn, doctor: CurrentDoctor, session: SessionDep) -> CertificateOut:
    return await svc.create_certificate(session, patient_id, data, doctor.id)


@doctor_router.post("/patients/{patient_id}/analyses", response_model=AnalysisOut, status_code=status.HTTP_201_CREATED)
async def doctor_analysis(patient_id: int, data: AnalysisIn, doctor: CurrentDoctor, session: SessionDep) -> AnalysisOut:
    return await svc.create_analysis(session, patient_id, data, doctor.id)


@doctor_router.patch("/analyses/{analysis_id}", response_model=AnalysisOut)
async def doctor_update_analysis(
    analysis_id: int, data: AnalysisUpdateIn, doctor: CurrentDoctor, session: SessionDep
) -> AnalysisOut:
    return await svc.update_analysis(session, analysis_id, data, doctor.id)


@doctor_router.post("/{kind}/{doc_id}/file", response_model=UploadedOut)
async def doctor_upload(
    kind: DocumentKind, doc_id: int, file: UploadFile, doctor: CurrentDoctor, session: SessionDep
) -> UploadedOut:
    return await svc.upload_file(session, kind, doc_id, file, doctor.id)


@doctor_router.get("/{kind}/{doc_id}/file", response_class=FileResponse)
async def doctor_download(kind: DocumentKind, doc_id: int, doctor: CurrentDoctor, session: SessionDep) -> FileResponse:
    path = await svc.file_path_for_download(session, kind, doc_id, doctor_id=doctor.id)
    return _pdf(path, kind, doc_id)


# ---------- Администратор: медкарты всех пациентов ----------

admin_router = APIRouter(prefix="/admin", tags=["Админ: медкарта"], dependencies=[Depends(require_role("admin"))])


@admin_router.get("/patients/{patient_id}/card", response_model=PatientCardOut)
async def admin_card(patient_id: int, session: SessionDep) -> PatientCardOut:
    return await svc.patient_card(session, patient_id, None)


@admin_router.post("/patients/{patient_id}/sick-leaves", response_model=SickLeaveOut, status_code=status.HTTP_201_CREATED)
async def admin_sick_leave(patient_id: int, data: SickLeaveIn, session: SessionDep) -> SickLeaveOut:
    return await svc.create_sick_leave(session, patient_id, data, None)


@admin_router.post("/patients/{patient_id}/certificates", response_model=CertificateOut, status_code=status.HTTP_201_CREATED)
async def admin_certificate(patient_id: int, data: CertificateIn, session: SessionDep) -> CertificateOut:
    return await svc.create_certificate(session, patient_id, data, None)


@admin_router.post("/patients/{patient_id}/analyses", response_model=AnalysisOut, status_code=status.HTTP_201_CREATED)
async def admin_analysis(patient_id: int, data: AnalysisIn, session: SessionDep) -> AnalysisOut:
    return await svc.create_analysis(session, patient_id, data, None)


@admin_router.patch("/analyses/{analysis_id}", response_model=AnalysisOut)
async def admin_update_analysis(analysis_id: int, data: AnalysisUpdateIn, session: SessionDep) -> AnalysisOut:
    return await svc.update_analysis(session, analysis_id, data, None)


@admin_router.post("/{kind}/{doc_id}/file", response_model=UploadedOut)
async def admin_upload(kind: DocumentKind, doc_id: int, file: UploadFile, session: SessionDep) -> UploadedOut:
    return await svc.upload_file(session, kind, doc_id, file, None)


@admin_router.get("/{kind}/{doc_id}/file", response_class=FileResponse)
async def admin_download(kind: DocumentKind, doc_id: int, session: SessionDep) -> FileResponse:
    path = await svc.file_path_for_download(session, kind, doc_id)
    return _pdf(path, kind, doc_id)
