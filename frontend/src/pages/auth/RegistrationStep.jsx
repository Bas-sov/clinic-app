import { useState } from 'react';

import { useAuth } from '@/auth/auth-context';
import Button from '@/components/Button';
import CodeInput from '@/components/CodeInput';
import TextField from '@/components/TextField';
import ResendCode from '@/pages/auth/ResendCode';
import styles from '@/pages/auth/PatientLogin.module.css';
import { formatPhone, todayISO } from '@/utils/format';

const FIELDS = ['last_name', 'first_name', 'middle_name', 'birth_date'];
// Код проверяется ещё раз при регистрации и живёт 5 минут с момента отправки.
const CODE_ERRORS = new Set(['code_expired', 'code_attempts_exceeded', 'code_invalid']);

/**
 * Шаг 3: анкета нового пациента. Если код успел истечь, анкета остаётся заполненной,
 * а прямо в ней появляется ввод нового кода.
 */
export default function RegistrationStep({ contact, initialCode, sentAt, onResend, onConflict }) {
  const { register } = useAuth();
  const [form, setForm] = useState({
    last_name: '',
    first_name: '',
    middle_name: '',
    birth_date: '',
  });
  const [code, setCode] = useState(initialCode);
  const [needNewCode, setNeedNewCode] = useState(false);
  const [codeError, setCodeError] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const isEmail = contact.includes('@');

  function field(name) {
    return {
      value: form[name],
      error: errors[name],
      onChange: (e) => {
        setForm((prev) => ({ ...prev, [name]: e.target.value }));
        setErrors((prev) => ({ ...prev, [name]: null, common: null }));
      },
    };
  }

  async function submit(event) {
    event.preventDefault();
    const empty = {
      last_name: form.last_name.trim() ? null : 'Введите фамилию',
      first_name: form.first_name.trim() ? null : 'Введите имя',
      birth_date: form.birth_date ? null : 'Укажите дату рождения',
    };
    if (Object.values(empty).some(Boolean)) {
      setErrors(empty);
      return;
    }
    if (code.length !== 6) {
      setErrors({ common: 'Введите новый код из сообщения' });
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      await register({
        contact,
        code,
        last_name: form.last_name.trim(),
        first_name: form.first_name.trim(),
        middle_name: form.middle_name.trim() || null,
        birth_date: form.birth_date,
      });
      // Пациент создан и вошёл — в кабинет уведёт GuestOnly.
    } catch (e) {
      setLoading(false);
      if (CODE_ERRORS.has(e.code)) {
        setNeedNewCode(true);
        setCodeError(e.message);
        setCode('');
      } else if (e.code === 'patient_already_exists') {
        onConflict(`${e.message}. Войдите по коду ещё раз.`);
      } else {
        const fieldErrors = Object.fromEntries(FIELDS.map((name) => [name, e.fieldError?.(name)]));
        const hasFieldError = Object.values(fieldErrors).some(Boolean);
        setErrors({ ...fieldErrors, common: hasFieldError ? null : e.message });
      }
    }
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <TextField
        label={isEmail ? 'Email' : 'Телефон'}
        value={isEmail ? contact : formatPhone(contact)}
        readOnly
        hint="Будете входить по нему. Второй контакт добавит администратор клиники."
      />
      <div className={styles.row}>
        <TextField label="Фамилия" autoComplete="family-name" {...field('last_name')} />
        <TextField label="Имя" autoComplete="given-name" {...field('first_name')} />
      </div>
      <TextField
        label="Отчество"
        hint="Если есть"
        autoComplete="additional-name"
        {...field('middle_name')}
      />
      <TextField
        label="Дата рождения"
        type="date"
        min="1900-01-01"
        max={todayISO()}
        autoComplete="bday"
        {...field('birth_date')}
      />

      {needNewCode && (
        <div className={styles.codeBlock}>
          {codeError && (
            <p className={styles.error} role="alert">
              {codeError}
            </p>
          )}
          <p className={styles.muted}>Анкета сохранена. Запросите новый код и введите его здесь.</p>
          <ResendCode
            sentAt={sentAt}
            onResend={async () => {
              await onResend();
              setCodeError(null);
            }}
            onError={setCodeError}
          />
          <CodeInput
            value={code}
            error={Boolean(codeError)}
            onChange={(value) => {
              setCode(value);
              setCodeError(null);
              setErrors((prev) => ({ ...prev, common: null }));
            }}
          />
        </div>
      )}

      {errors.common && (
        <p className={styles.error} role="alert">
          {errors.common}
        </p>
      )}
      <Button type="submit" variant="main" block loading={loading}>
        Зарегистрироваться
      </Button>
    </form>
  );
}
