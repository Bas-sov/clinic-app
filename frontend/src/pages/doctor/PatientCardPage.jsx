import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import { useAuth } from '@/auth/auth-context';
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
} from '@/pages/doctor/api';
import DoctorLayout from '@/pages/doctor/Layout';
import { fullName } from '@/utils/format';

/**
 * Медкарта пациента у врача. Чужого пациента (без записей к этому врачу) сервер отдаёт как
 * «не найден». Открыть можно только свой приём: чужие сервер врачу не отдаёт.
 */
export default function PatientCardPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { data: card, loading, error, reload } = useApiData(() => getPatientCard(id), [id]);

  const goBack = () => (location.key === 'default' ? navigate('/doctor/today') : navigate(-1));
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
  const visitLink = (v) =>
    v.doctor?.id === user.id ? `/doctor/appointments/${v.appointment_id}` : null;

  return (
    <DoctorLayout
      title="Медицинская карта"
      subtitle={card && fullName(card.patient)}
      onBack={goBack}
    >
      <MedcardView card={card} actions={actions} visitLink={visitLink} onChanged={reload}>
        {loading && <Spinner />}
        {error &&
          (notFound ? (
            <ErrorMessage title="Пациент не найден">
              Медкарта доступна, только если пациент был у вас на приёме.
            </ErrorMessage>
          ) : (
            <ErrorMessage onRetry={reload}>{error.message}</ErrorMessage>
          ))}
      </MedcardView>
    </DoctorLayout>
  );
}
