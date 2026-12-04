import { todayISO } from '@/utils/format';

// Столько рецептов сервер принимает за один приём.
export const MAX_PRESCRIPTIONS = 20;

export const emptyPrescription = () => ({
  key: crypto.randomUUID(),
  medicine: '',
  dosage: '',
  instructions: '',
  valid_until: '',
});

/** Ошибки по строкам до отправки на сервер; null — всё в порядке. */
export function validatePrescriptions(rows) {
  const today = todayISO();
  const errors = rows.map((row) => ({
    medicine: row.medicine.trim() ? null : 'Введите название препарата',
    valid_until: row.valid_until && row.valid_until < today ? 'Срок не может быть в прошлом' : null,
  }));
  return errors.some((e) => e.medicine || e.valid_until) ? errors : null;
}

/** Строки редактора → формат API: пустые необязательные поля — null. */
export const toPrescriptionsPayload = (rows) =>
  rows.map((row) => ({
    medicine: row.medicine.trim(),
    dosage: row.dosage.trim() || null,
    instructions: row.instructions.trim() || null,
    valid_until: row.valid_until || null,
  }));
