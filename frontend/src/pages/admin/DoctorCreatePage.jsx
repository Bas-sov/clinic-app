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
import { DoctorFields } from '@/pages/admin/FormFields';
import {
  DOCTOR_EMPTY,
  doctorPayload,
  MIN_PASSWORD,
  validateDoctor,
  validatePassword,
} from '@/pages/admin/forms';
import AdminLayout from '@/pages/admin/Layout';
import { useCreateForm } from '@/pages/admin/useCreateForm';

const validate = (v) => ({ ...validateDoctor(v), password: validatePassword(v.password) });

/** Новый врач: вход по email и паролю, которые администратор передаёт врачу. */
export default function DoctorCreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const specialties = useApiData(listSpecialties, []);
  const form = useCreateForm({ ...DOCTOR_EMPTY, password: '' });

  async function request(values) {
    const doctor = await createDoctor({ ...doctorPayload(values), password: values.password });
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
            <DoctorFields form={form} specialties={specialties} />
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
