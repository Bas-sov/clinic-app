import { useState } from 'react';

import styles from '@/pages/auth/PatientLogin.module.css';
import { RESEND_SECONDS, useSecondsLeft } from '@/pages/auth/useSecondsLeft';

/** «Отправить код повторно через 0:42», затем ссылка. Ошибку отправки отдаёт в onError. */
export default function ResendCode({ sentAt, onResend, onError }) {
  const secondsLeft = useSecondsLeft(sentAt, RESEND_SECONDS);
  const [sending, setSending] = useState(false);

  async function resend() {
    setSending(true);
    try {
      await onResend();
    } catch (e) {
      onError(e.message);
    } finally {
      setSending(false);
    }
  }

  if (secondsLeft > 0) {
    const ss = String(secondsLeft % 60).padStart(2, '0');
    return (
      <p className={styles.muted}>
        Отправить код повторно через {Math.floor(secondsLeft / 60)}:{ss}
      </p>
    );
  }
  return (
    <button type="button" className={styles.link} onClick={resend} disabled={sending}>
      {sending ? 'Отправляем…' : 'Отправить код повторно'}
    </button>
  );
}
