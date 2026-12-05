import { CalendarClock, KeyRound, Save } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Button from '@/components/Button';
import Card from '@/components/Card';
import ConfirmDialog from '@/components/ConfirmDialog';
import ErrorMessage from '@/components/ErrorMessage';
import Spinner from '@/components/Spinner';
import TextField from '@/components/TextField';
import { useToast } from '@/components/toast-context';
import { getDoctor, listSpecialties, setDoctorPassword, updateDoctor } from '@/pages/admin/api';
import styles from '@/pages/admin/Directory.module.css';
import { DoctorFields } from '@/pages/admin/FormFields';
import {
  doctorPayload,
  doctorValues,
  MIN_PASSWORD,
  validateDoctor,
  validatePassword,
} from '@/pages/admin/forms';
import AdminLayout from '@/pages/admin/Layout';
import { useCreateForm } from '@/pages/admin/useCreateForm';
import { fullName } from '@/utils/format';

function EditForm({ doctor, specialties, onSaved }) {
  const toast = useToast();
  const form = useCreateForm(doctorValues(doctor));

  async function request(values) {
    await updateDoctor(doctor.id, doctorPayload(values));
    toast('Данные врача сохранены');
    onSaved();
  }

  return (
    <Card>
      <form
        className={styles.form}
        onSubmit={(e) => form.submit(e, { validate: validateDoctor, request })}
        noValidate
      >
        <DoctorFields form={form} specialties={specialties} edit />
        {form.errors.common && <p className={styles.formError}>{form.errors.common}</p>}
        <Button type="submit" variant="main" block icon={Save} loading={form.saving}>
          Сохранить
        </Button>
      </form>
    </Card>
  );
}

function PasswordForm({ doctor }) {
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);

  function ask(event) {
    event.preventDefault();
    const found = validatePassword(password);
    if (found) setError(found);
    else setConfirming(true);
  }

  async function save() {
    setSaving(true);
    try {
      await setDoctorPassword(doctor.id, password);
      toast('Новый пароль задан');
      setPassword('');
      setConfirming(false);
    } catch (e) {
      setConfirming(false);
      setError(e.fieldError?.('password') ?? e.message);
    }
    setSaving(false);
  }

  return (
    <Card>
      <form className={styles.form} onSubmit={ask} noValidate>
        <p className={styles.name}>Новый пароль</p>
        <TextField
          label="Пароль"
          type="password"
          autoComplete="new-password"
          hint={`Не короче ${MIN_PASSWORD} символов. Старый пароль знать не нужно`}
          maxLength={128}
          value={password}
          error={error}
          onChange={(e) => {
            setPassword(e.target.value);
            setError(null);
          }}
        />
        <Button type="submit" variant="outline" icon={KeyRound}>
          Задать пароль
        </Button>
      </form>
      <ConfirmDialog
        open={confirming}
        title={`Задать новый пароль врачу ${fullName(doctor)}?`}
        text="Старый пароль перестанет подходить для входа. Уже открытые сеансы врача продолжат работать."
        confirmLabel="Задать пароль"
        cancelLabel="Отмена"
        loading={saving}
        onConfirm={save}
        onCancel={() => setConfirming(false)}
      />
    </Card>
  );
}

/** Карточка врача: изменение данных и новый пароль. Расписание врача — по ссылке. */
export default function DoctorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const doctor = useApiData(() => getDoctor(id), [id]);
  const specialties = useApiData(listSpecialties, []);
  const d = doctor.data;
  const notFound = doctor.error?.status === 404 || doctor.error?.status === 422;

  const goBack = () => (location.key === 'default' ? navigate('/admin/doctors') : navigate(-1));

  return (
    <AdminLayout title="Врач" subtitle={d && fullName(d)} onBack={goBack}>
      <div className={styles.column}>
        {doctor.loading && !d && <Spinner />}
        {doctor.error &&
          (notFound ? (
            <ErrorMessage title="Врач не найден" />
          ) : (
            <ErrorMessage onRetry={doctor.reload}>{doctor.error.message}</ErrorMessage>
          ))}
        {specialties.error && (
          <ErrorMessage onRetry={specialties.reload}>{specialties.error.message}</ErrorMessage>
        )}

        {d && (
          <>
            <Button
              as={Link}
              to={`/admin/schedule?doctor=${d.id}`}
              variant="soft"
              icon={CalendarClock}
            >
              Расписание врача
            </Button>
            {/* key — чтобы при переходе к другому врачу форма взяла его данные. */}
            <EditForm key={d.id} doctor={d} specialties={specialties} onSaved={doctor.reload} />
            <PasswordForm doctor={d} />
          </>
        )}
      </div>
    </AdminLayout>
  );
}
