import { api, download } from '@/api/client';

// Запросы кабинета администратора. Адреса и поля — как в бэкенде (/docs → разделы «Админ»).
// Списки с постраничностью принимают { limit, offset } и возвращают { items, total }.

// ---------- Записи на приём ----------

/** params: { on_date, date_from, date_to, doctor_id, cabinet, patient_id, appointment_status, limit, offset }. */
export const listAppointments = (params) => api('/admin/appointments', { query: params });
export const getAppointment = (id) => api(`/admin/appointments/${id}`);
/** { patient_id, schedule_id, service_id }. */
export const createAppointment = (data) =>
  api('/admin/appointments', { method: 'POST', body: data });
export const cancelAppointment = (id, reason) =>
  api(`/admin/appointments/${id}/cancel`, { method: 'POST', body: { reason } });
export const rescheduleAppointment = (id, scheduleId) =>
  api(`/admin/appointments/${id}/reschedule`, {
    method: 'POST',
    body: { schedule_id: scheduleId },
  });
/** «Пришёл» — только для процедурного кабинета (без врача). */
export const markAttended = (id) => api(`/admin/appointments/${id}/attended`, { method: 'POST' });
export const markNoShow = (id) => api(`/admin/appointments/${id}/no-show`, { method: 'POST' });

// ---------- Расписание ----------

/** params: { doctor_id, cabinet, slot_status, date_from, date_to, limit, offset }. */
export const listSlots = (params) => api('/admin/schedule', { query: params });
/** { doctor_id | null, cabinet, date_from, date_to, weekdays: [1..7], start_time, end_time, slot_minutes }. */
export const createSlotsBatch = (data) =>
  api('/admin/schedule/batch', { method: 'POST', body: data });
/** status: 'free' | 'unavailable'. */
export const setSlotStatus = (id, status) =>
  api(`/admin/schedule/${id}`, { method: 'PATCH', body: { status } });
export const deleteSlot = (id) => api(`/admin/schedule/${id}`, { method: 'DELETE' });

// ---------- Врачи ----------

/** params: { search, specialty_id, include_inactive, limit, offset }. */
export const listDoctors = (params) => api('/admin/doctors', { query: params });
export const getDoctor = (id) => api(`/admin/doctors/${id}`);
export const createDoctor = (data) => api('/admin/doctors', { method: 'POST', body: data });
export const updateDoctor = (id, data) =>
  api(`/admin/doctors/${id}`, { method: 'PATCH', body: data });
export const setDoctorPassword = (id, password) =>
  api(`/admin/doctors/${id}/password`, { method: 'POST', body: { password } });
export const deactivateDoctor = (id) => api(`/admin/doctors/${id}/deactivate`, { method: 'POST' });
export const activateDoctor = (id) => api(`/admin/doctors/${id}/activate`, { method: 'POST' });

// ---------- Администраторы ----------

export const listAdmins = (includeInactive = false) =>
  api('/admin/administrators', { query: { include_inactive: includeInactive } });
export const createAdmin = (data) => api('/admin/administrators', { method: 'POST', body: data });
export const updateAdmin = (id, data) =>
  api(`/admin/administrators/${id}`, { method: 'PATCH', body: data });
export const setAdminPassword = (id, password) =>
  api(`/admin/administrators/${id}/password`, { method: 'POST', body: { password } });
export const deactivateAdmin = (id) =>
  api(`/admin/administrators/${id}/deactivate`, { method: 'POST' });
export const activateAdmin = (id) =>
  api(`/admin/administrators/${id}/activate`, { method: 'POST' });

// ---------- Пациенты ----------

/** params: { search, limit, offset }. */
export const listPatients = (params) => api('/admin/patients', { query: params });
export const getPatient = (id) => api(`/admin/patients/${id}`);
export const createPatient = (data) => api('/admin/patients', { method: 'POST', body: data });
export const updatePatient = (id, data) =>
  api(`/admin/patients/${id}`, { method: 'PATCH', body: data });
export const getPatientCard = (id) => api(`/admin/patients/${id}/card`);

// ---------- Прайс ----------

export const listSpecialties = () => api('/admin/specialties');
export const createSpecialty = (name) =>
  api('/admin/specialties', { method: 'POST', body: { name } });
export const renameSpecialty = (id, name) =>
  api(`/admin/specialties/${id}`, { method: 'PATCH', body: { name } });
export const deleteSpecialty = (id) => api(`/admin/specialties/${id}`, { method: 'DELETE' });

/** category: 'consultation' | 'analysis' | 'procedure' (необязательно). */
export const listServices = (category) => api('/admin/services', { query: { category } });
export const getService = (id) => api(`/admin/services/${id}`);
export const createService = (data) => api('/admin/services', { method: 'POST', body: data });
export const updateService = (id, data) =>
  api(`/admin/services/${id}`, { method: 'PATCH', body: data });

// ---------- Документы пациента ----------

export const createSickLeave = (patientId, data) =>
  api(`/admin/patients/${patientId}/sick-leaves`, { method: 'POST', body: data });
export const createCertificate = (patientId, data) =>
  api(`/admin/patients/${patientId}/certificates`, { method: 'POST', body: data });
export const createAnalysis = (patientId, data) =>
  api(`/admin/patients/${patientId}/analyses`, { method: 'POST', body: data });
export const updateAnalysis = (analysisId, data) =>
  api(`/admin/analyses/${analysisId}`, { method: 'PATCH', body: data });

/** kind: 'analyses' | 'sick-leaves' | 'certificates' | 'prescriptions'; file — PDF до 10 МБ. */
export function uploadDocumentFile(kind, docId, file) {
  const form = new FormData();
  form.append('file', file);
  return api(`/admin/${kind}/${docId}/file`, { method: 'POST', body: form });
}

export const downloadDocumentFile = (kind, docId) =>
  download(`/admin/${kind}/${docId}/file`, `${kind}-${docId}.pdf`);

// ---------- Каталог и свободные слоты (для записи пациента по звонку) ----------
// Общие справочники, как у пациента: только врачи и услуги, на которые можно записаться.

export const listCatalogDoctors = () => api('/doctors');
/** category: 'analysis' | 'procedure' | 'consultation' (необязательно). */
export const listCatalogServices = (category) => api('/services', { query: { category } });

export const getDoctorSlots = (doctorId, dateFrom, dateTo) =>
  api(`/doctors/${doctorId}/slots`, { query: { date_from: dateFrom, date_to: dateTo } });
export const getServiceSlots = (serviceId, dateFrom, dateTo) =>
  api(`/services/${serviceId}/slots`, { query: { date_from: dateFrom, date_to: dateTo } });

// ---------- Профиль ----------

export const changePassword = (oldPassword, newPassword) =>
  api('/me/password', {
    method: 'POST',
    body: { old_password: oldPassword, new_password: newPassword },
  });
