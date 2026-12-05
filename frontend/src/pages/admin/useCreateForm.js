import { useState } from 'react';

// Отказы сервера, у которых есть своё поле в форме.
const CODE_FIELDS = {
  phone_taken: 'phone',
  email_taken: 'email',
  doctor_has_appointments: 'specialty_id',
  contact_required: 'phone',
  consultation_exists: 'specialty_id',
};

/**
 * Состояние формы добавления и изменения (пациент, врач). Имена полей формы совпадают с полями
 * API — поэтому ошибки 422 сервера ложатся на поля без перевода. Ошибка без поля — в errors.common.
 */
export function useCreateForm(initial) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  /** linked — поля с общей ошибкой («телефон или email»): ввод в одно снимает её со всех. */
  function field(name, linked = []) {
    return {
      value: values[name],
      error: errors[name],
      onChange: (e) => {
        setValues((prev) => ({ ...prev, [name]: e.target.value }));
        setErrors((prev) => ({
          ...prev,
          ...Object.fromEntries([name, ...linked].map((n) => [n, null])),
          common: null,
        }));
      },
    };
  }

  /** validate(values) → { поле: текст }; request(values) — запрос; при ошибке — разбор ответа. */
  async function submit(event, { validate, request }) {
    event.preventDefault();
    const found = validate(values);
    if (Object.values(found).some(Boolean)) {
      setErrors(found);
      return;
    }
    setSaving(true);
    try {
      await request(values);
      // Форма изменения остаётся на экране после сохранения — кнопку нужно вернуть.
      setSaving(false);
    } catch (e) {
      const own = CODE_FIELDS[e.code];
      const fromServer = Object.fromEntries(
        Object.keys(initial).map((name) => [name, e.fieldError?.(name)]),
      );
      if (own) setErrors({ [own]: e.message });
      else if (Object.values(fromServer).some(Boolean)) setErrors(fromServer);
      else setErrors({ common: e.fields?.find((f) => !f.field)?.message ?? e.message });
      setSaving(false);
    }
  }

  /** Задать значение напрямую — для полей не из TextField (галочка, выбор вида). */
  function set(name, value) {
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: null, common: null }));
  }

  return { values, field, set, submit, saving, errors };
}

/** Пустые строки → null, остальное без пробелов по краям. */
export const cleanPayload = (values) =>
  Object.fromEntries(
    Object.entries(values).map(([k, v]) => [k, typeof v === 'string' ? v.trim() || null : v]),
  );
