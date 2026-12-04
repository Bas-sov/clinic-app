import { Plus, Trash2 } from 'lucide-react';

import Button from '@/components/Button';
import TextField from '@/components/TextField';
import styles from '@/pages/doctor/components/PrescriptionsEditor.module.css';
import { emptyPrescription, MAX_PRESCRIPTIONS } from '@/pages/doctor/prescriptions';
import { todayISO } from '@/utils/format';

/**
 * Список рецептов приёма: добавить, изменить, удалить.
 * value — [{ key, medicine, dosage, instructions, valid_until }], errors — [{ medicine, valid_until }] по строкам.
 */
export default function PrescriptionsEditor({ value, onChange, errors = [], disabled = false }) {
  function change(index, field, fieldValue) {
    onChange(value.map((row, i) => (i === index ? { ...row, [field]: fieldValue } : row)));
  }

  return (
    <div className={styles.list}>
      {value.length === 0 && <p className={styles.muted}>Рецептов нет — добавьте, если нужно.</p>}

      {value.map((row, index) => (
        <fieldset key={row.key} className={styles.row} disabled={disabled}>
          <div className={styles.rowHead}>
            <legend className={styles.legend}>Препарат {index + 1}</legend>
            <button
              type="button"
              className={styles.remove}
              onClick={() => onChange(value.filter((_, i) => i !== index))}
              aria-label={`Удалить препарат ${index + 1}`}
            >
              <Trash2 size={18} />
            </button>
          </div>
          <TextField
            label="Название"
            value={row.medicine}
            onChange={(e) => change(index, 'medicine', e.target.value)}
            error={errors[index]?.medicine}
          />
          <div className={styles.pair}>
            <TextField
              label="Дозировка"
              placeholder="500 мг"
              value={row.dosage}
              onChange={(e) => change(index, 'dosage', e.target.value)}
            />
            <TextField
              label="Действует до"
              type="date"
              min={todayISO()}
              value={row.valid_until}
              onChange={(e) => change(index, 'valid_until', e.target.value)}
              error={errors[index]?.valid_until}
            />
          </div>
          <TextField
            as="textarea"
            label="Как принимать"
            value={row.instructions}
            onChange={(e) => change(index, 'instructions', e.target.value)}
          />
        </fieldset>
      ))}

      {value.length < MAX_PRESCRIPTIONS && !disabled && (
        <Button
          variant="soft"
          icon={Plus}
          onClick={() => onChange([...value, emptyPrescription()])}
        >
          Добавить препарат
        </Button>
      )}
    </div>
  );
}
