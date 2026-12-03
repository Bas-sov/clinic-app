import { api, download } from '@/api/client';

// Запросы кабинета пациента. Адреса и поля — как в бэкенде (/docs → разделы «Пациент» и «Каталог»).

// ---------- Профиль ----------

/** Только изменяемые поля: { last_name, first_name, middle_name, birth_date }. Телефон и email меняет администратор. */
export const updateProfile = (data) => api('/patient/profile', { method: 'PATCH', body: data });

// ---------- Каталог ----------

export const getClinic = () => api('/clinic', { auth: false });
export const listSpecialties = () => api('/specialties');
/** category: 'consultation' | 'analysis' | 'procedure' | undefined (все). */
export const listServices = (category) => api('/services', { query: { category } });
export const listDoctors = (specialtyId) =>
  api('/doctors', { query: { specialty_id: specialtyId } });
export const getDoctor = (id) => api(`/doctors/${id}`);
/** Свободные слоты врача: dateFrom, dateTo — 'YYYY-MM-DD'. */
export const getDoctorSlots = (id, dateFrom, dateTo) =>
  api(`/doctors/${id}/slots`, { query: { date_from: dateFrom, date_to: dateTo } });
/** Свободные слоты услуги без врача (процедурный кабинет). */
export const getServiceSlots = (id, dateFrom, dateTo) =>
  api(`/services/${id}/slots`, { query: { date_from: dateFrom, date_to: dateTo } });

// ---------- Записи ----------

/** scope: 'upcoming' | 'past'. Возвращает { items, total }. */
export const listAppointments = (scope, { limit = 50, offset = 0 } = {}) =>
  api('/patient/appointments', { query: { scope, limit, offset } });
export const getAppointment = (id) => api(`/patient/appointments/${id}`);
export const bookAppointment = (scheduleId, serviceId) =>
  api('/patient/appointments', {
    method: 'POST',
    body: { schedule_id: scheduleId, service_id: serviceId },
  });
export const cancelAppointment = (id, reason) =>
  api(`/patient/appointments/${id}/cancel`, { method: 'POST', body: { reason: reason || null } });
/** Перенос — только к тому же врачу или в тот же кабинет. */
export const rescheduleAppointment = (id, scheduleId) =>
  api(`/patient/appointments/${id}/reschedule`, {
    method: 'POST',
    body: { schedule_id: scheduleId },
  });

// ---------- Медкарта ----------

export const listAnalyses = () => api('/patient/analyses');
export const listSickLeaves = () => api('/patient/sick-leaves');
export const listCertificates = () => api('/patient/certificates');
export const listPrescriptions = () => api('/patient/prescriptions');
/** kind: 'analyses' | 'sick-leaves' | 'certificates' | 'prescriptions'. */
export const downloadDocumentFile = (kind, docId, filename) =>
  download(`/patient/${kind}/${docId}/file`, filename);
