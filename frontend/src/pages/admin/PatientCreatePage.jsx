import { UserPlus } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

import Button from '@/components/Button';
import Card from '@/components/Card';
import { useToast } from '@/components/toast-context';
import { createPatient } from '@/pages/admin/api';
import styles from '@/pages/admin/Directory.module.css';
import { PatientFields } from '@/pages/admin/FormFields';
import { PATIENT_EMPTY, patientPayload, validatePatient } from '@/pages/admin/forms';
import AdminLayout from '@/pages/admin/Layout';
import { useCreateForm } from '@/pages/admin/useCreateForm';

/** Новый пациент (например, позвонил впервые). Войти он сможет сам — по коду на телефон или email. */
export default function PatientCreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const form = useCreateForm(PATIENT_EMPTY);

  async function request(values) {
    const patient = await createPatient(patientPayload(values));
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
            onSubmit={(e) => form.submit(e, { validate: validatePatient, request })}
            noValidate
          >
            <PatientFields form={form} />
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
