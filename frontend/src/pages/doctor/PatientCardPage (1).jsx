import { ChevronDown } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import { useAuth } from '@/auth/auth-context';
import Badge from '@/components/Badge';
import Card from '@/components/Card';
import DocumentCard from '@/components/DocumentCard';
import ErrorMessage from '@/components/ErrorMessage';
import Spinner from '@/components/Spinner';
import { useToast } from '@/components/toast-context';
import {
  createAnalysis,
  createCertificate,
  createSickLeave,
  downloadDocumentFile,
  getPatientCard,
} from '@/pages/doctor/api';
import AnalysisResultForm from '@/pages/doctor/components/AnalysisResultForm';
import {
  AddAnalysisForm,
  AddCertificateForm,
  AddSickLeaveForm,
} from '@/pages/doctor/components/DocumentForms';
import UploadPdfButton from '@/pages/doctor/components/UploadPdfButton';
import DoctorLayout from '@/pages/doctor/Layout';
import styles from '@/pages/doctor/PatientCardPage.module.css';
import { DOCUMENT_KINDS } from '@/utils/documents';
import {
  APPOINTMENT_STATUS,
  formatDate,
  formatPhone,
  formatTime,
  fullName,
  plural,
  shortName,
} from '@/utils/format';

// Ключи ответа /card для разделов документов (kind — как в адресах API).
const SECTIONS = [
  ['analyses', 'analyses'],
  ['sick-leaves', 'sick_leaves'],
  ['certificates', 'certificates'],
  ['prescriptions', 'prescriptions'],
];

// Форма и запрос создания по виду документа. Рецепты создаются только на приёме.
const CREATORS = {
  analyses: [AddAnalysisForm, createAnalysis],
  'sick-leaves': [AddSickLeaveForm, createSickLeave],
  certificates: [AddCertificateForm, createCertificate],
};

function AddDocument({ kind, patientId, onCreated }) {
  if (!CREATORS[kind]) return null;
  const [Form, create] = CREATORS[kind];
  return <Form onCreate={(data) => create(patientId, data)} onCreated={onCreated} />;
}

function Section({ title, count, children }) {
  return (
    <details className={styles.section}>
      <summary className={styles.summary}>
        <span>
          {title} <span className={styles.count}>({count})</span>
        </span>
        <ChevronDown size={18} className={styles.chevron} aria-hidden="true" />
      </summary>
      <div className={styles.sectionBody}>{children}</div>
    </details>
  );
}

/**
 * Медкарта пациента у врача: разделы документов как в макете, загрузка PDF, результат анализа,
 * история визитов. Чужой пациент (без записей к этому врачу) сервер отдаёт как «не найден».
 */
export default function PatientCardPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { user } = useAuth();
  const { data: card, loading, error, reload } = useApiData(() => getPatientCard(id), [id]);

  const goBack = () => (location.key === 'default' ? navigate('/doctor/today') : navigate(-1));
  const notFound = error?.status === 404 || error?.status === 422;
  const patient = card?.patient;

  async function download(kind, doc) {
    try {
      await downloadDocumentFile(kind, doc.id);
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  return (
    <DoctorLayout title="Медицинская карта" subtitle={patient && fullName(patient)} onBack={goBack}>
      <div className={styles.column}>
        {loading && <Spinner />}
        {error &&
          (notFound ? (
            <ErrorMessage title="Пациент не найден">
              Медкарта доступна, только если пациент был у вас на приёме.
            </ErrorMessage>
          ) : (
            <ErrorMessage onRetry={reload}>{error.message}</ErrorMessage>
          ))}

        {patient && (
          <Card>
            <p className={styles.name}>{fullName(patient)}</p>
            <p className={styles.muted}>
              Медкарта № {patient.medical_card_number}
              {patient.age != null &&
                ` · ${patient.age} ${plural(patient.age, ['год', 'года', 'лет'])}`}
              {patient.birth_date && ` · ${formatDate(patient.birth_date)}`}
            </p>
            {(patient.phone || patient.email) && (
              <p className={styles.muted}>
                {[patient.phone && formatPhone(patient.phone), patient.email]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </Card>
        )}

        {card &&
          SECTIONS.map(([kind, key]) => (
            <Section key={kind} title={DOCUMENT_KINDS[kind].title} count={card[key].length}>
              <AddDocument kind={kind} patientId={id} onCreated={reload} />
              {card[key].length === 0 && (
                <p className={styles.muted}>{DOCUMENT_KINDS[kind].empty}</p>
              )}
              {card[key].map((doc) => (
                <DocumentCard
                  key={doc.id}
                  kind={kind}
                  doc={doc}
                  onDownload={() => download(kind, doc)}
                >
                  {kind === 'analyses' && <AnalysisResultForm analysis={doc} onSaved={reload} />}
                  <UploadPdfButton
                    kind={kind}
                    docId={doc.id}
                    hasFile={doc.has_file}
                    onUploaded={reload}
                  />
                </DocumentCard>
              ))}
            </Section>
          ))}

        {card && (
          <Section title="Записи" count={card.visits.length}>
            {card.visits.length === 0 && <p className={styles.muted}>Визитов пока нет</p>}
            {card.visits.map((v) => {
              const status = APPOINTMENT_STATUS[v.status];
              // Открыть можно только свой приём: чужие сервер врачу не отдаёт.
              const own = v.doctor?.id === user.id;
              return (
                <Card key={v.appointment_id}>
                  <div className={styles.visitHead}>
                    <p className={styles.visitTitle}>{v.service}</p>
                    <Badge tone={status.tone}>{status.label}</Badge>
                  </div>
                  <p className={styles.muted}>
                    {formatDate(v.work_date)} · {formatTime(v.start_time)}
                    {v.doctor && ` · ${shortName(v.doctor)}, ${v.doctor.specialty.toLowerCase()}`}
                  </p>
                  {v.conclusion && <p className={styles.text}>{v.conclusion}</p>}
                  {own && (
                    <Link to={`/doctor/appointments/${v.appointment_id}`}>Открыть приём</Link>
                  )}
                </Card>
              );
            })}
          </Section>
        )}
      </div>
    </DoctorLayout>
  );
}
