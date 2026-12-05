import { Plus, Save } from 'lucide-react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Button from '@/components/Button';
import Card from '@/components/Card';
import ErrorMessage from '@/components/ErrorMessage';
import Spinner from '@/components/Spinner';
import { useToast } from '@/components/toast-context';
import {
  createService,
  getService,
  listServices,
  listSpecialties,
  updateService,
} from '@/pages/admin/api';
import styles from '@/pages/admin/Directory.module.css';
import { ServiceFields } from '@/pages/admin/FormFields';
import { SERVICE_EMPTY, servicePayload, serviceValues, validateService } from '@/pages/admin/forms';
import AdminLayout from '@/pages/admin/Layout';
import { useCreateForm } from '@/pages/admin/useCreateForm';

const none = () => Promise.resolve(null);

function ServiceForm({ initial, service, specialties, onDone }) {
  const toast = useToast();
  const form = useCreateForm(initial);
  const create = !service;

  async function request(values) {
    const payload = servicePayload(values, { create });
    if (create) await createService(payload);
    else await updateService(service.id, payload);
    toast(create ? 'Услуга добавлена' : 'Услуга сохранена');
    onDone();
  }

  return (
    <Card>
      <form
        className={styles.form}
        onSubmit={(e) => form.submit(e, { validate: validateService, request })}
        noValidate
      >
        <ServiceFields form={form} specialties={specialties} edit={!create} />
        {form.errors.common && <p className={styles.formError}>{form.errors.common}</p>}
        <Button
          type="submit"
          variant="main"
          block
          icon={create ? Plus : Save}
          loading={form.saving}
        >
          {create ? 'Добавить услугу' : 'Сохранить'}
        </Button>
      </form>
    </Card>
  );
}

/**
 * Добавление (/admin/services/new, ?specialty= — сразу приём для специальности) и изменение
 * (/admin/services/:id) услуги. Вид и специальность сервер позволяет задать только при создании.
 */
export default function ServicePage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const create = !id;

  const service = useApiData(create ? none : () => getService(id), [id]);
  const allSpecialties = useApiData(listSpecialties, []);
  const services = useApiData(create ? () => listServices('consultation') : none, [create]);

  // Для нового приёма — только специальности, у которых приёма ещё нет (у специальности он один).
  const taken = new Set(services.data?.map((s) => s.specialty_id));
  const specialties = create
    ? {
        loading: allSpecialties.loading || services.loading,
        data: allSpecialties.data?.filter((s) => !taken.has(s.id)),
      }
    : allSpecialties;

  const preset = params.get('specialty');
  const ready = create ? Boolean(allSpecialties.data && services.data) : Boolean(service.data);
  const initial = create
    ? preset
      ? { ...SERVICE_EMPTY, category: 'consultation', specialty_id: preset }
      : SERVICE_EMPTY
    : service.data && serviceValues(service.data);

  const back = () => (location.key === 'default' ? navigate('/admin/services') : navigate(-1));
  const error = service.error ?? allSpecialties.error ?? services.error;
  const notFound = service.error?.status === 404 || service.error?.status === 422;

  return (
    <AdminLayout
      title={create ? 'Новая услуга' : 'Услуга'}
      subtitle={service.data?.name}
      onBack={back}
    >
      <div className={styles.column}>
        {!ready && !error && <Spinner />}
        {error &&
          (notFound ? (
            <ErrorMessage title="Услуга не найдена" />
          ) : (
            <ErrorMessage
              onRetry={() => {
                service.reload();
                allSpecialties.reload();
                services.reload();
              }}
            >
              {error.message}
            </ErrorMessage>
          ))}
        {ready && (
          <ServiceForm
            key={id ?? 'new'}
            initial={initial}
            service={service.data}
            specialties={specialties}
            onDone={back}
          />
        )}
      </div>
    </AdminLayout>
  );
}
