import { useState } from 'react';

import { useAuth } from '@/auth/auth-context';
import AuthLayout from '@/pages/auth/AuthLayout';
import CodeStep from '@/pages/auth/CodeStep';
import ContactStep from '@/pages/auth/ContactStep';
import RegistrationStep from '@/pages/auth/RegistrationStep';
import { RESEND_SECONDS } from '@/pages/auth/useSecondsLeft';

const TITLES = {
  contact: ['Вход или регистрация', 'Пришлём код для входа на телефон или почту'],
  code: ['Введите код', 'Вход или регистрация'],
  register: ['Регистрация', 'Расскажите немного о себе'],
};

/**
 * Вход пациента по коду: /login/patient. Шаги: контакт → код → (если новый) анкета.
 * Контакт и код живут здесь, а не в адресе: сервер проверяет код ещё раз при регистрации,
 * и код не должен попасть в историю браузера. После входа в кабинет уводит GuestOnly.
 */
export default function PatientLoginPage() {
  const { requestCode } = useAuth();
  const [step, setStep] = useState('contact');
  const [contact, setContact] = useState('');
  const [sentAt, setSentAt] = useState(0);
  const [code, setCode] = useState('');
  const [notice, setNotice] = useState(null);

  // contact — строка ровно в том виде, в каком её получит сервер на всех шагах.
  async function sendCode(value) {
    await requestCode(value);
    setContact(value);
    setSentAt(Date.now());
  }

  async function submitContact(value) {
    setNotice(null);
    const waiting = Date.now() - sentAt < RESEND_SECONDS * 1000;
    // Тот же контакт, и код ещё «свежий» — новый запрос сервер всё равно отклонит.
    if (!(value === contact && waiting)) {
      try {
        await sendCode(value);
      } catch (e) {
        // Код недавно уже отправили (например, страницу обновили) — он действует, идём вводить.
        if (e.code !== 'code_resend_too_early') throw e;
        setContact(value);
        setSentAt(Date.now());
      }
    }
    setStep('code');
  }

  function backToContact(message = null) {
    setNotice(message);
    setStep('contact');
  }

  const [title, subtitle] = TITLES[step];

  return (
    <AuthLayout roleLabel="Пациент" title={title} subtitle={subtitle}>
      {step === 'contact' && (
        <ContactStep initialContact={contact} notice={notice} onSubmit={submitContact} />
      )}
      {step === 'code' && (
        <CodeStep
          contact={contact}
          sentAt={sentAt}
          onResend={() => sendCode(contact)}
          onChangeContact={() => backToContact()}
          onRegistrationRequired={(verifiedCode) => {
            setCode(verifiedCode);
            setStep('register');
          }}
        />
      )}
      {step === 'register' && (
        <RegistrationStep
          contact={contact}
          initialCode={code}
          sentAt={sentAt}
          onResend={() => sendCode(contact)}
          onConflict={backToContact}
        />
      )}
    </AuthLayout>
  );
}
