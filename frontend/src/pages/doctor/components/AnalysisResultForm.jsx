import { ClipboardPen } from 'lucide-react';
import { useState } from 'react';

import Button from '@/components/Button';
import TextField from '@/components/TextField';
import { useToast } from '@/components/toast-context';
import { updateAnalysis } from '@/pages/doctor/api';
import styles from '@/pages/doctor/PatientCardPage.module.css';

/** «Внести результат» анализа: после сохранения сервер сам пересчитает статус («Готов»). */
export default function AnalysisResultForm({ analysis, onSaved }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState(analysis.result ?? '');
  const [comment, setComment] = useState(analysis.comment ?? '');
  const [saving, setSaving] = useState(false);

  if (!open) {
    return (
      <Button variant="soft" icon={ClipboardPen} block onClick={() => setOpen(true)}>
        {analysis.result ? 'Изменить результат' : 'Внести результат'}
      </Button>
    );
  }

  async function save() {
    setSaving(true);
    try {
      await updateAnalysis(analysis.id, {
        result: result.trim() || null,
        comment: comment.trim() || null,
      });
      toast('Результат сохранён');
      setOpen(false);
      onSaved();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.inlineForm}>
      <TextField
        as="textarea"
        label="Результат"
        value={result}
        onChange={(e) => setResult(e.target.value)}
      />
      <TextField
        as="textarea"
        label="Комментарий"
        hint="Необязательно"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />
      <div className={styles.actions}>
        <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
          Отмена
        </Button>
        <Button variant="main" onClick={save} loading={saving}>
          Сохранить
        </Button>
      </div>
    </div>
  );
}
