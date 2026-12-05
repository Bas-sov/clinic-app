import { Save } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Button from '@/components/Button';
import Card from '@/components/Card';
import ErrorMessage from '@/components/ErrorMessage';
import Spinner from '@/components/Spinner';
import { useToast } from '@/components/toast-context';
import { getPatient, updatePatient } from '@/pages/admin/api';
import styles from '@/pages/admin/Directory.module.css';
import { PatientFields } from '@/pages/admin/FormFields';
import { patientPayload, patientValues, validatePatient } from '@/pages/admin/forms';
import AdminLayout from '@/pages/admin/Layout';
import { useCreateForm } from '@/pages/admin/useCreateForm';
import { fullName } from '@/utils/format';

function EditForm({ patient, onSaved }) {
  const toast = useToast();
  const form = useCreateForm(patientValues(patient));

  async function request(values) {
    await updatePatient(patient.id, patientPayload(values));
    toast('Данные пациента сохранены');
    onSaved();
  }

  return (
    <Card>
      <form
        className={styles.form}
        onSubmit={(e) => form.submit(e, { validate: validatePatient, request })}
        noValidate
      >
        <p className={styles.muted}>Медкарта № {patient.medical_card_number}</p>
        <PatientFields form={form} />
        {form.errors.common && <p className={styles.formError}>{form.errors.common}</p>}
        <Button type="submit" variant="main" block icon={Save} loading={form.saving}>
          Сохранить
        </Button>
      </form>
    </Card>
  );
}

/** Изменение данных пациента. После сохранения — обратно в медкарту. */
export default function PatientEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const patient = useApiData(() => getPatient(id), [id]);
  const p = patient.data;
  const notFound = patient.error?.status === 404 || patient.error?.status === 422;
  const medcard = `/admin/patients/${id}`;

  // Назад — на медкарту, откуда пришли: иначе в истории окажутся две медкарты подряд.
  const back = () =>
    location.key === 'default' ? navigate(medcard, { replace: true }) : navigate(-1);

  return (
    <AdminLayout title="Данные пациента" subtitle={p && fullName(p)} onBack={back}>
      <div className={styles.column}>
        {patient.loading && <Spinner />}
        {patient.error &&
          (notFound ? (
            <ErrorMessage title="Пациент не найден" />
          ) : (
            <ErrorMessage onRetry={patient.reload}>{patient.error.message}</ErrorMessage>
          ))}
        {p && <EditForm key={p.id} patient={p} onSaved={back} />}
      </div>
    </AdminLayout>
  );
}
