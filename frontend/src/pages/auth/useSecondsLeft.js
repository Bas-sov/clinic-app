import { useEffect, useState } from 'react';

// Столько же сервер ждёт между отправками кода (CODE_RESEND_SECONDS).
export const RESEND_SECONDS = 60;

/** Сколько секунд осталось до конца ожидания, начатого в момент startedAt (мс). */
export function useSecondsLeft(startedAt, seconds) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const left = Math.ceil((startedAt + seconds * 1000 - now) / 1000);
  return Math.min(seconds, Math.max(0, left));
}
