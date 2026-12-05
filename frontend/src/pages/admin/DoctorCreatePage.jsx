import { UserPlus } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Button from '@/components/Button';
import Card from '@/components/Card';
import ErrorMessage from '@/components/ErrorMessage';
import TextField from '@/components/TextField';
import { useToast } from '@/components/toast-context';
import { createDoctor, listSpecialties } from '@/pages/admin/api';
import styles from '@/pages/admin/Directory.module.css';
import AdminLayout from '@/pages/admin/Layout';
import { cleanPayload, useCreateForm } from '@/pages/admin/useCreateForm';

const MIN_PASSWORD = 8;

const EMPTY = {
  last_name: '',
  first_name: '',
  middle_name: '',
  specialty_id: '',
  cabinet: '',
  experience_years: '',
  phone: '',
  email: '',
  password: '',
};

function validate(v) {
  const years = v.experience_years.trim();
  return {
    last_name: v.last_name.trim() ? null : 'Укажите фамилию',
    first_name: v.first_name.trim() ? null : 'Укажите имя',
    specialty_id: v.specialty_id ? null : 'Выберите специальность',
    phone: v.phone.trim() ? null : 'Укажите телефон',
    email: v.email.trim() ? null : 'Укажите email — это логин врача',
    password: v.password.length >= MIN_PASSWORD ? null : `Не короче ${MIN_PASSWORD} символов`,
    experience_years:
      !years || (/^\d+$/.test(years) && Number(years) <= 70) ? null : 'Число от 0 до 70',
  };
}

/** Новый врач: вход по email и паролю, которые администратор передаёт врачу. */
export default function DoctorCreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const specialties = useApiData(listSpecialties, []);
  const form = useCreateForm(EMPTY);

  async function request(values) {
    const payload = cleanPayload(values);
    const doctor = await createDoctor({
      ...payload,
      password: values.password,
      specialty_id: Number(values.specialty_id),
      experience_years: payload.experience_years === null ? null : Number(payload.experience_years),
    });
    toast('Врач добавлен. Создайте ему слоты в расписании');
    navigate(`/admin/schedule?doctor=${doctor.id}`, { replace: true });
  }

  const goBack = () => (location.key === 'default' ? navigate('/admin/doctors') : navigate(-1));

  return (
    <AdminLayout title="Новый врач" onBack={goBack}>
      <div className={styles.column}>
        {specialties.error && (
          <ErrorMessage onRetry={specialties.reload}>{specialties.error.message}</ErrorMessage>
        )}
        <Card>
          <form
            className={styles.form}
            onSubmit={(e) => form.submit(e, { validate, request })}
            noValidate
          >
            <div className={styles.pair}>
              <TextField label="Фамилия" maxLength={100} {...form.field('last_name')} />
              <TextField label="Имя" maxLength={100} {...form.field('first_name')} />
            </div>
            <TextField
              label="Отчество"
              hint="Необязательно"
              maxLength={100}
              {...form.field('middle_name')}
            />
            <TextField
              as="select"
              label="Специальность"
              placeholder={specialties.loading ? 'Загрузка…' : 'Выберите специальность'}
              options={(specialties.data ?? []).map((s) => ({
                value: String(s.id),
                label: s.name,
              }))}
              {...form.field('specialty_id')}
            />
            <div className={styles.pair}>
              <TextField
                label="Кабинет"
                hint="Подставится при создании слотов"
                maxLength={20}
                {...form.field('cabinet')}
              />
              <TextField
                label="Стаж, лет"
                inputMode="numeric"
                hint="Необязательно"
                maxLength={2}
                {...form.field('experience_years')}
              />
            </div>
            <div className={styles.pair}>
              <TextField
                label="Телефон"
                type="tel"
                placeholder="+7 900 000-00-00"
                maxLength={20}
                {...form.field('phone')}
              />
              <TextField
                label="Email (логин)"
                type="email"
                maxLength={255}
                {...form.field('email')}
              />
            </div>
            <TextField
              label="Пароль"
              type="password"
              autoComplete="new-password"
              hint={`Не короче ${MIN_PASSWORD} символов. Передайте его врачу вместе с email`}
              maxLength={128}
              {...form.field('password')}
            />
            {form.errors.common && <p className={styles.formError}>{form.errors.common}</p>}
            <Button type="submit" variant="main" block icon={UserPlus} loading={form.saving}>
              Добавить врача
            </Button>
          </form>
        </Card>
      </div>
    </AdminLayout>
  );
}
