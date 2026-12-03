import { Link } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import DocumentCard from '@/components/DocumentCard';
import EmptyState from '@/components/EmptyState';
import ErrorMessage from '@/components/ErrorMessage';
import Spinner from '@/components/Spinner';
import { useToast } from '@/components/toast-context';
import {
  downloadDocumentFile,
  listAnalyses,
  listCertificates,
  listPrescriptions,
  listSickLeaves,
} from '@/pages/patient/api';
import styles from '@/pages/patient/AppointmentsPage.module.css';
import PatientLayout from '@/pages/patient/Layout';
import { useGoBack } from '@/pages/patient/useGoBack';
import { DOCUMENT_KINDS } from '@/utils/documents';

const LOADERS = {
  analyses: listAnalyses,
  'sick-leaves': listSickLeaves,
  certificates: listCertificates,
  prescriptions: listPrescriptions,
};

/** Раздел медкарты с документами одного вида: /patient/medcard/analyses и т. д. (kind из routes.jsx). */
export default function DocumentsPage({ kind }) {
  const toast = useToast();
  const goBack = useGoBack('/patient/medcard');
  const { title, empty } = DOCUMENT_KINDS[kind];
  const { data, loading, error, reload } = useApiData(LOADERS[kind], [kind]);

  async function download(doc) {
    try {
      await downloadDocumentFile(kind, doc.id, `${kind}-${doc.id}.pdf`);
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  return (
    <PatientLayout title={title} subtitle="Медицинская карта" onBack={goBack}>
      <div className={styles.column}>
        {loading && <Spinner />}
        {error && <ErrorMessage onRetry={reload}>{error.message}</ErrorMessage>}
        {data?.length === 0 && <EmptyState title={empty} />}
        {data?.map((doc) => (
          <DocumentCard key={doc.id} kind={kind} doc={doc} onDownload={() => download(doc)}>
            {doc.appointment_id && (
              <Link to={`/patient/medcard/appointments/${doc.appointment_id}`}>Открыть приём</Link>
            )}
          </DocumentCard>
        ))}
      </div>
    </PatientLayout>
  );
}
