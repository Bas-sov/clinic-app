import { LogOut, Save } from 'lucide-react';
import { useState } from 'react';

import { useAuth } from '@/auth/auth-context';
import Button from '@/components/Button';
import Card from '@/components/Card';
import TextField from '@/components/TextField';
import { useToast } from '@/components/toast-context';
import { updateProfile } from '@/pages/patient/api';
import PatientLayout from '@/pages/patient/Layout';
import styles from '@/pages/patient/ProfilePage.module.css';
import { formatPhone, fullName, todayISO } from '@/utils/format';

const FIELDS = ['last_name', 'first_name', 'middle_name', 'birth_date'];

const formFrom = (user) => Object.fromEntries(FIELDS.map((name) => [name, user[name] ?? '']));

/**
 * Профиль пациента: ФИО и дату рождения меняет сам, телефон и email — администратор.
 * Здесь же «Выйти» — на телефоне другой кнопки нет.
 */
export default function ProfilePage() {
  const { user, logout, reloadUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState(() => formFrom(user));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const saved = formFrom(user);
  const changed = FIELDS.filter((name) => form[name].trim() !== saved[name]);

  function field(name) {
    return {
      value: form[name],
      error: errors[name],
      onChange: (e) => {
        setForm((prev) => ({ ...prev, [name]: e.target.value }));
        setErrors((prev) => ({ ...prev, [name]: null }));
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

    // Сервер меняет только переданные поля; пустое отчество — null, чтобы стереть его.
    const data = Object.fromEntries(changed.map((name) => [name, form[name].trim() || null]));
    setSaving(true);
    try {
      await updateProfile(data);
      await reloadUser();
      toast('Данные сохранены');
    } catch (e) {
      const fieldErrors = Object.fromEntries(FIELDS.map((name) => [name, e.fieldError?.(name)]));
      setErrors(fieldErrors);
      if (!Object.values(fieldErrors).some(Boolean)) toast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <PatientLayout title="Профиль" subtitle={fullName(user)}>
      <div className={styles.column}>
        <Card as="form" onSubmit={submit} noValidate>
          <p className={styles.heading}>Личные данные</p>
          <TextField label="Фамилия" autoComplete="family-name" {...field('last_name')} />
          <TextField label="Имя" autoComplete="given-name" {...field('first_name')} />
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
            {...field('birth_date')}
          />
          <Button
            type="submit"
            variant="main"
            icon={Save}
            block
            loading={saving}
            disabled={changed.length === 0}
          >
            Сохранить изменения
          </Button>
        </Card>

        <Card>
          <p className={styles.heading}>Контакты для входа</p>
          <div>
            <p className={styles.label}>Телефон</p>
            <p>{user.phone ? formatPhone(user.phone) : '—'}</p>
          </div>
          <Card.Divider />
          <div>
            <p className={styles.label}>Email</p>
            <p>{user.email ?? '—'}</p>
          </div>
          <p className={styles.hint}>
            Чтобы изменить контакты, обратитесь к администратору клиники.
          </p>
        </Card>

        <Button variant="outline" icon={LogOut} block onClick={logout}>
          Выйти
        </Button>
      </div>
    </PatientLayout>
  );
}
