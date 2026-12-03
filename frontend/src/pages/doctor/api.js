import { api, download } from '@/api/client';

// Запросы кабинета врача. Адреса и поля — как в бэкенде (/docs → разделы «Врач»).

// ---------- Приёмы ----------

/** Очередь на день: onDate 'YYYY-MM-DD' (по умолчанию сегодня). */
export const getDayQueue = (onDate) => api('/doctor/appointments', { query: { on_date: onDate } });

/** Число записей по дням месяца: month 'YYYY-MM'. */
export const getMonthLoad = (month) => api('/doctor/appointments/month', { query: { month } });

export const getAppointment = (id) => api(`/doctor/appointments/${id}`);

/** «Пациент пришёл? — Да». */
export const startAppointment = (id) => api(`/doctor/appointments/${id}/start`, { method: 'POST' });

/** «Пациент пришёл? — Нет». */
export const markNoShow = (id) => api(`/doctor/appointments/${id}/no-show`, { method: 'POST' });

/** Завершить приём: { conclusion, prescriptions: [{ medicine, dosage, instructions, valid_until }] }. */
export const completeAppointment = (id, data) =>
  api(`/doctor/appointments/${id}/complete`, { method: 'POST', body: data });

// ---------- Медкарта пациента ----------

export const getPatientCard = (patientId) => api(`/doctor/patients/${patientId}/card`);

/** { number, start_date, end_date, diagnosis }. */
export const createSickLeave = (patientId, data) =>
  api(`/doctor/patients/${patientId}/sick-leaves`, { method: 'POST', body: data });

/** { type, issue_date, valid_until, description }. */
export const createCertificate = (patientId, data) =>
  api(`/doctor/patients/${patientId}/certificates`, { method: 'POST', body: data });

/** { name, analysis_date, result, comment }. */
export const createAnalysis = (patientId, data) =>
  api(`/doctor/patients/${patientId}/analyses`, { method: 'POST', body: data });

/** { result, comment }. */
export const updateAnalysis = (analysisId, data) =>
  api(`/doctor/analyses/${analysisId}`, { method: 'PATCH', body: data });

/** kind: 'analyses' | 'sick-leaves' | 'certificates' | 'prescriptions'; file — PDF до 10 МБ. */
export function uploadDocumentFile(kind, docId, file) {
  const form = new FormData();
  form.append('file', file);
  return api(`/doctor/${kind}/${docId}/file`, { method: 'POST', body: form });
}

export const downloadDocumentFile = (kind, docId) =>
  download(`/doctor/${kind}/${docId}/file`, `${kind}-${docId}.pdf`);

// ---------- Профиль ----------

export const changePassword = (oldPassword, newPassword) =>
  api('/me/password', {
    method: 'POST',
    body: { old_password: oldPassword, new_password: newPassword },
  });
