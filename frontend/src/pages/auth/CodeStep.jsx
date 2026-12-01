import { ShieldCheck } from 'lucide-react';
import { useRef, useState } from 'react';

import { useAuth } from '@/auth/auth-context';
import Button from '@/components/Button';
import CodeInput from '@/components/CodeInput';
import Notice from '@/components/Notice';
import ResendCode from '@/pages/auth/ResendCode';
import styles from '@/pages/auth/PatientLogin.module.css';
import { formatPhone } from '@/utils/format';

const CODE_LENGTH = 6;
const CODE_ERRORS = new Set(['code_invalid', 'code_expired', 'code_attempts_exceeded']);

/** Шаг 2: код из СМС или письма. Шестая цифра отправляет код сама. */
export default function CodeStep({
  contact,
  sentAt,
  onResend,
  onChangeContact,
  onRegistrationRequired,
}) {
  const { verifyCode } = useAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  // Новый key пересоздаёт поле кода: оно очищается и снова получает фокус.
  const [inputKey, setInputKey] = useState(0);
  // Попыток всего 5: не отправляем код, пока идёт запрос, и не шлём тот же код дважды.
  const busy = useRef(false);
  const lastSent = useRef(null);
  const isEmail = contact.includes('@');

  function resetCode() {
    setCode('');
    lastSent.current = null;
    setInputKey((k) => k + 1);
  }

  async function verify(value) {
    if (busy.current || value.length !== CODE_LENGTH || value === lastSent.current) return;
    busy.current = true;
    lastSent.current = value;
    setLoading(true);
    setError(null);
    try {
      const result = await verifyCode(contact, value);
      if (result.registrationRequired) onRegistrationRequired(value);
      // Иначе вход выполнен — в кабинет уведёт GuestOnly.
    } catch (e) {
      setError(e.message);
      // Неверный или мёртвый код стираем. При сбое сети код оставляем — повторить «Продолжить».
      if (CODE_ERRORS.has(e.code)) resetCode();
      else lastSent.current = null;
      setLoading(false);
    } finally {
      busy.current = false;
    }
  }

  async function resend() {
    await onResend();
    setError(null);
    resetCode();
  }

  return (
    <div className={styles.form}>
      <div>
        <p className={styles.muted}>Отправили код {isEmail ? 'на почту' : 'на номер'}</p>
        <p className={styles.contact}>{isEmail ? contact : formatPhone(contact)}</p>
        <button type="button" className={styles.link} onClick={onChangeContact}>
          {isEmail ? 'Изменить почту' : 'Изменить номер'}
        </button>
      </div>

      <p className={styles.label}>{isEmail ? 'Код из письма' : 'Код из СМС'}</p>
      <CodeInput
        key={inputKey}
        value={code}
        length={CODE_LENGTH}
        error={Boolean(error)}
        autoFocus
        onChange={(value) => {
          setCode(value);
          setError(null);
          verify(value);
        }}
      />
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {import.meta.env.DEV && (
        <p className={styles.devHint}>Режим разработки: код смотрите в окне сервера.</p>
      )}

      <ResendCode sentAt={sentAt} onResend={resend} onError={setError} />

      <Notice icon={ShieldCheck} title="Не сообщайте код другим">
        Сотрудники клиники никогда его не спрашивают. Код нужен только для входа в ваш кабинет.
      </Notice>

      <Button
        variant="main"
        block
        loading={loading}
        disabled={code.length !== CODE_LENGTH}
        onClick={() => verify(code)}
      >
        Продолжить
      </Button>
    </div>
  );
}
