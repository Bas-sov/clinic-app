import { UserPen } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Button from '@/components/Button';
import ErrorMessage from '@/components/ErrorMessage';
import MedcardView from '@/components/medcard/MedcardView';
import Spinner from '@/components/Spinner';
import {
  createAnalysis,
  createCertificate,
  createSickLeave,
  downloadDocumentFile,
  getPatientCard,
  updateAnalysis,
  uploadDocumentFile,
} from '@/pages/admin/api';
import AdminLayout from '@/pages/admin/Layout';
import { fullName } from '@/utils/format';

/** Пациент у администратора: медкарта целиком, любой визит открывается карточкой записи. */
export default function PatientPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { data: card, loading, error, reload } = useApiData(() => getPatientCard(id), [id]);

  const goBack = () => (location.key === 'default' ? navigate('/admin/patients') : navigate(-1));
  const notFound = error?.status === 404 || error?.status === 422;

  const actions = {
    download: downloadDocumentFile,
    upload: uploadDocumentFile,
    updateAnalysis,
    create: {
      analyses: (data) => createAnalysis(id, data),
      'sick-leaves': (data) => createSickLeave(id, data),
      certificates: (data) => createCertificate(id, data),
    },
  };
  const visitLink = (v) => `/admin/appointments/${v.appointment_id}`;

  return (
    <AdminLayout
      title="Медицинская карта"
      subtitle={card && fullName(card.patient)}
      onBack={goBack}
    >
      <MedcardView card={card} actions={actions} visitLink={visitLink} onChanged={reload}>
        {loading && <Spinner />}
        {error &&
          (notFound ? (
            <ErrorMessage title="Пациент не найден" />
          ) : (
            <ErrorMessage onRetry={reload}>{error.message}</ErrorMessage>
          ))}
        {card && (
          <Button as={Link} to={`/admin/patients/${id}/edit`} variant="soft" icon={UserPen}>
            Изменить данные
          </Button>
        )}
      </MedcardView>
    </AdminLayout>
  );
}
