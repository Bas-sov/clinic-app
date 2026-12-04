import { KeyRound } from 'lucide-react';
import { useState } from 'react';

import Button from '@/components/Button';
import styles from '@/components/ChangePasswordForm.module.css';
import TextField from '@/components/TextField';
import { useToast } from '@/components/toast-context';

const MIN_LENGTH = 8;
const EMPTY = { old: '', next: '', repeat: '' };

// Ошибки сервера, у которых есть своё поле.
const CODE_FIELDS = { wrong_password: 'old', same_password: 'next' };

/**
 * «Сменить пароль» для врача и администратора (у пациента пароля нет — он входит по коду).
 * Запрос приходит снаружи: onSubmit(oldPassword, newPassword) — каждая роль передаёт свой из api.js.
 */
export default function ChangePasswordForm({ onSubmit }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  function field(name) {
    return {
      value: values[name],
      error: errors[name],
      onChange: (e) => {
        setValues((prev) => ({ ...prev, [name]: e.target.value }));
        setErrors((prev) => ({ ...prev, [name]: null }));
      },
    };
  }

  function close() {
    setOpen(false);
    setValues(EMPTY);
    setErrors({});
  }

  async function submit(event) {
    event.preventDefault();
    const found = {
      old: values.old ? null : 'Введите текущий пароль',
      next: values.next.length >= MIN_LENGTH ? null : `Не короче ${MIN_LENGTH} символов`,
      repeat: values.repeat === values.next ? null : 'Пароли не совпадают',
    };
    if (Object.values(found).some(Boolean)) {
      setErrors(found);
      return;
    }
    setSaving(true);
    try {
      await onSubmit(values.old, values.next);
      toast('Пароль изменён');
      close();
    } catch (e) {
      const own = CODE_FIELDS[e.code];
      if (own) setErrors({ [own]: e.message });
      else if (e.fieldError?.('new_password')) setErrors({ next: e.fieldError('new_password') });
      else toast(e.message, 'error');
    }
    setSaving(false);
  }

  if (!open) {
    return (
      <Button variant="soft" icon={KeyRound} block onClick={() => setOpen(true)}>
        Сменить пароль
      </Button>
    );
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <TextField
        label="Текущий пароль"
        type="password"
        autoComplete="current-password"
        maxLength={128}
        {...field('old')}
      />
      <TextField
        label="Новый пароль"
        type="password"
        autoComplete="new-password"
        hint={`Не короче ${MIN_LENGTH} символов`}
        maxLength={128}
        {...field('next')}
      />
      <TextField
        label="Повторите новый пароль"
        type="password"
        autoComplete="new-password"
        maxLength={128}
        {...field('repeat')}
      />
      <div className={styles.actions}>
        <Button variant="outline" onClick={close} disabled={saving}>
          Отмена
        </Button>
        <Button type="submit" loading={saving}>
          Сохранить
        </Button>
      </div>
    </form>
  );
}
