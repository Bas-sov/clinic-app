import { UserPlus } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

import Button from '@/components/Button';
import Card from '@/components/Card';
import TextField from '@/components/TextField';
import { useToast } from '@/components/toast-context';
import { createPatient } from '@/pages/admin/api';
import styles from '@/pages/admin/Directory.module.css';
import AdminLayout from '@/pages/admin/Layout';
import { cleanPayload, useCreateForm } from '@/pages/admin/useCreateForm';
import { todayISO } from '@/utils/format';

const EMPTY = {
  last_name: '',
  first_name: '',
  middle_name: '',
  birth_date: '',
  phone: '',
  email: '',
};

function validate(v) {
  const contact = v.phone.trim() || v.email.trim() ? null : 'Укажите телефон или email';
  return {
    last_name: v.last_name.trim() ? null : 'Укажите фамилию',
    first_name: v.first_name.trim() ? null : 'Укажите имя',
    phone: contact,
    email: contact,
  };
}

/** Новый пациент (например, позвонил впервые). Войти он сможет сам — по коду на телефон или email. */
export default function PatientCreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const form = useCreateForm(EMPTY);

  async function request(values) {
    const patient = await createPatient(cleanPayload(values));
    toast(`Пациент добавлен, медкарта № ${patient.medical_card_number}`);
    navigate(`/admin/patients/${patient.id}`, { replace: true });
  }

  const goBack = () => (location.key === 'default' ? navigate('/admin/patients') : navigate(-1));

  return (
    <AdminLayout title="Новый пациент" onBack={goBack}>
      <div className={styles.column}>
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
            <div className={styles.pair}>
              <TextField
                label="Отчество"
                hint="Необязательно"
                maxLength={100}
                {...form.field('middle_name')}
              />
              <TextField
                label="Дата рождения"
                type="date"
                max={todayISO()}
                hint="Необязательно"
                {...form.field('birth_date')}
              />
            </div>
            <div className={styles.pair}>
              <TextField
                label="Телефон"
                type="tel"
                placeholder="+7 900 000-00-00"
                maxLength={20}
                {...form.field('phone', ['email'])}
              />
              <TextField
                label="Email"
                type="email"
                maxLength={255}
                {...form.field('email', ['phone'])}
              />
            </div>
            <p className={styles.muted}>
              Нужен телефон или email: на них пациент получает код для входа.
            </p>
            {form.errors.common && <p className={styles.formError}>{form.errors.common}</p>}
            <Button type="submit" variant="main" block icon={UserPlus} loading={form.saving}>
              Добавить пациента
            </Button>
          </form>
        </Card>
      </div>
    </AdminLayout>
  );
}
