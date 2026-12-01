import { useState } from 'react';

import Button from '@/components/Button';
import Notice from '@/components/Notice';
import Tabs from '@/components/Tabs';
import TextField from '@/components/TextField';
import styles from '@/pages/auth/PatientLogin.module.css';

const KINDS = [
  { value: 'phone', label: 'Телефон' },
  { value: 'email', label: 'Email' },
];
const PHONE_PREFIX = '+7 ';

// 10 цифр номера → '916 123-45-67' (по мере ввода).
function formatDigits(d) {
  let text = d.slice(0, 3);
  if (d.length > 3) text += ` ${d.slice(3, 6)}`;
  if (d.length > 6) text += `-${d.slice(6, 8)}`;
  if (d.length > 8) text += `-${d.slice(8, 10)}`;
  return text;
}

// Из того, что ввели или вставили, — 10 цифр после +7. Вставку «8916…» и «+7916…» тоже понимаем.
function toDigits(raw) {
  let digits = (raw.startsWith('+7') ? raw.slice(2) : raw).replace(/\D/g, '');
  if (digits.length === 11 && /^[78]/.test(digits)) digits = digits.slice(1);
  return digits.slice(0, 10);
}

/** Шаг 1: телефон или email, на который придёт код. */
export default function ContactStep({ initialContact, notice, onSubmit }) {
  const isEmail = initialContact.includes('@');
  const [kind, setKind] = useState(isEmail ? 'email' : 'phone');
  const [digits, setDigits] = useState(isEmail ? '' : initialContact.slice(2));
  const [email, setEmail] = useState(isEmail ? initialContact : '');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const value = kind === 'phone' ? `+7${digits}` : email.trim();
    if (kind === 'phone' && digits.length !== 10) {
      setError('Введите 10 цифр номера после +7');
      return;
    }
    if (kind === 'email' && !value.includes('@')) {
      setError('Введите адрес электронной почты');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await onSubmit(value);
    } catch (e) {
      setError(e.fieldError?.('contact') ?? e.message);
      setLoading(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      {notice && <p className={styles.error}>{notice}</p>}
      <Tabs
        label="Куда прислать код"
        items={KINDS}
        value={kind}
        onChange={(value) => {
          setKind(value);
          setError(null);
        }}
      />
      {kind === 'phone' ? (
        <TextField
          key="phone"
          label="Номер телефона"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          value={PHONE_PREFIX + formatDigits(digits)}
          onChange={(e) => {
            setDigits(toDigits(e.target.value));
            setError(null);
          }}
          error={error}
        />
      ) : (
        <TextField
          key="email"
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="name@mail.ru"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError(null);
          }}
          error={error}
        />
      )}
      <Button type="submit" variant="main" block loading={loading}>
        Получить код
      </Button>
      <Notice title="Впервые у нас?">
        Войдите так же по коду — после него попросим заполнить короткую анкету.
      </Notice>
    </form>
  );
}
