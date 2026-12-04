import { Upload } from 'lucide-react';
import { useRef, useState } from 'react';

import Button from '@/components/Button';
import { useToast } from '@/components/toast-context';
import { uploadDocumentFile } from '@/pages/doctor/api';

// Тот же предел, что на сервере: заранее проверяем, чтобы не грузить 50 МБ ради отказа.
const MAX_BYTES = 10 * 1024 * 1024;

/** «Загрузить PDF» / «Заменить PDF» для документа медкарты. onUploaded — перезагрузить медкарту. */
export default function UploadPdfButton({ kind, docId, hasFile, onUploaded }) {
  const toast = useToast();
  const input = useRef(null);
  const [uploading, setUploading] = useState(false);

  async function upload(file) {
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      toast('Можно загрузить только PDF-файл', 'error');
      return;
    }
    if (file.size > MAX_BYTES) {
      toast('Файл больше 10 МБ', 'error');
      return;
    }
    setUploading(true);
    try {
      await uploadDocumentFile(kind, docId, file);
      toast(hasFile ? 'PDF заменён' : 'PDF загружен');
      onUploaded();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setUploading(false);
    }
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="application/pdf,.pdf"
        hidden
        onChange={(e) => {
          const file = e.target.files[0];
          e.target.value = '';
          if (file) upload(file);
        }}
      />
      <Button
        variant="outline"
        icon={Upload}
        block
        loading={uploading}
        onClick={() => input.current.click()}
      >
        {hasFile ? 'Заменить PDF' : 'Загрузить PDF'}
      </Button>
    </>
  );
}
