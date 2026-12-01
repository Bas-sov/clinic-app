import { useState } from 'react';

import { useAuth } from '@/auth/auth-context';
import Button from '@/components/Button';
import TextField from '@/components/TextField';
import AuthLayout from '@/pages/auth/AuthLayout';
import styles from '@/pages/auth/StaffLoginPage.module.css';

const ROLE_LABELS = { doctor: 'Врач', admin: 'Администратор' };

/** Вход врача и администратора по email и паролю: /login/doctor и /login/admin. */
export default function StaffLoginPage({ role }) {
  const { staffLogin } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const empty = {
      email: email.trim() ? null : 'Введите email',
      password: password ? null : 'Введите пароль',
    };
    if (empty.email || empty.password) {
      setErrors(empty);
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      await staffLogin(role, email.trim(), password, remember);
      // Дальше переход в кабинет делает GuestOnly.
    } catch (error) {
      const fieldErrors = {
        email: error.fieldError?.('email'),
        password: error.fieldError?.('password'),
      };
      const hasFieldError = fieldErrors.email || fieldErrors.password;
      setErrors({ ...fieldErrors, common: hasFieldError ? null : error.message });
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      roleLabel={ROLE_LABELS[role]}
      title="Войти в аккаунт"
      subtitle="Введите адрес электронной почты и пароль для входа"
    >
      <form className={styles.form} onSubmit={submit} noValidate>
        <TextField
          label="Email"
          type="email"
          autoComplete="username"
          inputMode="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setErrors((prev) => ({ ...prev, email: null, common: null }));
          }}
          error={errors.email}
        />
        <TextField
          label="Пароль"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setErrors((prev) => ({ ...prev, password: null, common: null }));
          }}
          error={errors.password}
        />
        <label className={styles.remember}>
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
          />
          Запомнить меня
        </label>
        {errors.common && (
          <p className={styles.error} role="alert">
            {errors.common}
          </p>
        )}
        <Button type="submit" variant="main" block loading={loading}>
          Войти
        </Button>
        <p className={styles.note}>Нет доступа? Учётную запись выдаёт администратор клиники.</p>
      </form>
    </AuthLayout>
  );
}
