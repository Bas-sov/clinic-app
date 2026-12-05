import { cleanPayload } from '@/pages/admin/useCreateForm';

// Общие правила форм врача и пациента — для добавления и для изменения.

export const MIN_PASSWORD = 8;

const text = (value) => (value == null ? '' : String(value));

// ---------- Врач ----------

export const DOCTOR_EMPTY = {
  last_name: '',
  first_name: '',
  middle_name: '',
  specialty_id: '',
  cabinet: '',
  experience_years: '',
  phone: '',
  email: '',
  education: '',
};

/** Данные врача из API → значения полей формы. */
export const doctorValues = (doctor) => ({
  last_name: doctor.last_name,
  first_name: doctor.first_name,
  middle_name: text(doctor.middle_name),
  specialty_id: String(doctor.specialty.id),
  cabinet: text(doctor.cabinet),
  experience_years: text(doctor.experience_years),
  phone: doctor.phone,
  email: doctor.email,
  education: text(doctor.education),
});

export function validateDoctor(v) {
  const years = v.experience_years.trim();
  return {
    last_name: v.last_name.trim() ? null : 'Укажите фамилию',
    first_name: v.first_name.trim() ? null : 'Укажите имя',
    specialty_id: v.specialty_id ? null : 'Выберите специальность',
    phone: v.phone.trim() ? null : 'Укажите телефон',
    email: v.email.trim() ? null : 'Укажите email — это логин врача',
    experience_years:
      !years || (/^\d+$/.test(years) && Number(years) <= 70) ? null : 'Число от 0 до 70',
  };
}

export const validatePassword = (password) =>
  password.length >= MIN_PASSWORD ? null : `Не короче ${MIN_PASSWORD} символов`;

/** Значения формы → тело запроса. Пустые необязательные поля уходят как null (очистить). */
export function doctorPayload(values) {
  const payload = cleanPayload(values);
  return {
    ...payload,
    specialty_id: Number(values.specialty_id),
    experience_years: payload.experience_years === null ? null : Number(payload.experience_years),
  };
}

// ---------- Пациент ----------

export const PATIENT_EMPTY = {
  last_name: '',
  first_name: '',
  middle_name: '',
  birth_date: '',
  phone: '',
  email: '',
};

export const patientValues = (patient) => ({
  last_name: patient.last_name,
  first_name: patient.first_name,
  middle_name: text(patient.middle_name),
  birth_date: text(patient.birth_date),
  phone: text(patient.phone),
  email: text(patient.email),
});

export function validatePatient(v) {
  const contact = v.phone.trim() || v.email.trim() ? null : 'Укажите телефон или email';
  return {
    last_name: v.last_name.trim() ? null : 'Укажите фамилию',
    first_name: v.first_name.trim() ? null : 'Укажите имя',
    phone: contact,
    email: contact,
  };
}

export const patientPayload = cleanPayload;
