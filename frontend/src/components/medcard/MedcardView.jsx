import { ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';

import Badge from '@/components/Badge';
import Card from '@/components/Card';
import DocumentCard from '@/components/DocumentCard';
import AnalysisResultForm from '@/components/medcard/AnalysisResultForm';
import {
  AddAnalysisForm,
  AddCertificateForm,
  AddSickLeaveForm,
} from '@/components/medcard/DocumentForms';
import styles from '@/components/medcard/Medcard.module.css';
import UploadPdfButton from '@/components/medcard/UploadPdfButton';
import { useToast } from '@/components/toast-context';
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

// Формы добавления по виду документа. Рецепты создаются только на приёме.
const ADD_FORMS = {
  analyses: AddAnalysisForm,
  'sick-leaves': AddSickLeaveForm,
  certificates: AddCertificateForm,
};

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

function PatientInfo({ patient }) {
  return (
    <Card>
      <p className={styles.name}>{fullName(patient)}</p>
      <p className={styles.muted}>
        Медкарта № {patient.medical_card_number}
        {patient.age != null && ` · ${patient.age} ${plural(patient.age, ['год', 'года', 'лет'])}`}
        {patient.birth_date && ` · ${formatDate(patient.birth_date)}`}
      </p>
      {(patient.phone || patient.email) && (
        <p className={styles.muted}>
          {[patient.phone && formatPhone(patient.phone), patient.email].filter(Boolean).join(' · ')}
        </p>
      )}
    </Card>
  );
}

function Visit({ visit, link }) {
  const status = APPOINTMENT_STATUS[visit.status];
  return (
    <Card>
      <div className={styles.visitHead}>
        <p className={styles.visitTitle}>{visit.service}</p>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>
      <p className={styles.muted}>
        {formatDate(visit.work_date)} · {formatTime(visit.start_time)}
        {visit.doctor && ` · ${shortName(visit.doctor)}, ${visit.doctor.specialty.toLowerCase()}`}
      </p>
      {visit.conclusion && <p className={styles.text}>{visit.conclusion}</p>}
      {link && <Link to={link}>Открыть приём</Link>}
    </Card>
  );
}

/**
 * Медкарта пациента — общая для врача и администратора. Запросы приходят снаружи через actions:
 *   download(kind, docId), upload(kind, docId, file), updateAnalysis(id, data),
 *   create[kind](data) — для analyses / sick-leaves / certificates.
 * visitLink(visit) — адрес «Открыть приём» или null. onChanged — перезагрузить медкарту.
 * children выводятся над карточкой (загрузка, ошибки).
 */
export default function MedcardView({ card, actions, visitLink, onChanged, children }) {
  const toast = useToast();

  async function download(kind, doc) {
    try {
      await actions.download(kind, doc.id);
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  function addForm(kind) {
    const Form = ADD_FORMS[kind];
    const create = actions.create?.[kind];
    return Form && create && <Form onCreate={create} onCreated={onChanged} />;
  }

  return (
    <div className={styles.column}>
      {children}
      {card && <PatientInfo patient={card.patient} />}

      {card &&
        SECTIONS.map(([kind, key]) => (
          <Section key={kind} title={DOCUMENT_KINDS[kind].title} count={card[key].length}>
            {addForm(kind)}
            {card[key].length === 0 && <p className={styles.muted}>{DOCUMENT_KINDS[kind].empty}</p>}
            {card[key].map((doc) => (
              <DocumentCard
                key={doc.id}
                kind={kind}
                doc={doc}
                onDownload={() => download(kind, doc)}
              >
                {kind === 'analyses' && (
                  <AnalysisResultForm
                    analysis={doc}
                    onSave={(data) => actions.updateAnalysis(doc.id, data)}
                    onSaved={onChanged}
                  />
                )}
                <UploadPdfButton
                  hasFile={doc.has_file}
                  onUpload={(file) => actions.upload(kind, doc.id, file)}
                  onUploaded={onChanged}
                />
              </DocumentCard>
            ))}
          </Section>
        ))}

      {card && (
        <Section title="Записи" count={card.visits.length}>
          {card.visits.length === 0 && <p className={styles.muted}>Визитов пока нет</p>}
          {card.visits.map((v) => (
            <Visit key={v.appointment_id} visit={v} link={visitLink?.(v)} />
          ))}
        </Section>
      )}
    </div>
  );
}
