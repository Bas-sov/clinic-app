import { Download } from 'lucide-react';
import { useState } from 'react';

import Badge from '@/components/Badge';
import Button from '@/components/Button';
import Card from '@/components/Card';
import styles from '@/components/DocumentCard.module.css';
import { DOCUMENT_STATUS, documentRows, documentTitle } from '@/utils/documents';
import { shortName } from '@/utils/format';

/**
 * Карточка документа медкарты: заголовок, статус, поля, врач и «Скачать PDF».
 * kind — 'analyses' | 'sick-leaves' | 'certificates' | 'prescriptions'.
 * onDownload — async, вызывается по кнопке (кнопки нет, если у документа нет файла).
 * children — свои действия роли (ссылка на приём, «Загрузить PDF» у врача и т. п.).
 */
export default function DocumentCard({ kind, doc, onDownload, children }) {
  const [downloading, setDownloading] = useState(false);
  const status = DOCUMENT_STATUS[doc.status];

  async function download() {
    setDownloading(true);
    try {
      await onDownload();
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Card>
      <div className={styles.top}>
        <p className={styles.title}>{documentTitle(kind, doc)}</p>
        {status && <Badge tone={status.tone}>{status.label}</Badge>}
      </div>

      <dl className={styles.rows}>
        {documentRows(kind, doc).map(([label, value]) => (
          <div key={label} className={styles.row}>
            <dt className={styles.label}>{label}</dt>
            <dd className={styles.value}>{value}</dd>
          </div>
        ))}
        {doc.doctor && (
          <div className={styles.row}>
            <dt className={styles.label}>Врач</dt>
            <dd className={styles.value}>
              {shortName(doc.doctor)}, {doc.doctor.specialty.toLowerCase()}
            </dd>
          </div>
        )}
      </dl>

      {children}

      {doc.has_file && onDownload ? (
        <Button variant="soft" icon={Download} block loading={downloading} onClick={download}>
          Скачать PDF
        </Button>
      ) : (
        !doc.has_file && <p className={styles.label}>PDF ещё не загружен</p>
      )}
    </Card>
  );
}
