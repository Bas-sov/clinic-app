import { Check } from 'lucide-react';

import styles from '@/components/TimeSlots.module.css';
import { formatTime } from '@/utils/format';

/** Сетка свободного времени: slots — [{ id, start_time }], value — id выбранного слота. */
export default function TimeSlots({ slots, value, onChange }) {
  return (
    <div className={styles.grid} role="group" aria-label="Свободное время">
      {slots.map((slot) => {
        const selected = slot.id === value;
        return (
          <button
            key={slot.id}
            type="button"
            className={[styles.slot, selected && styles.selected].filter(Boolean).join(' ')}
            aria-pressed={selected}
            onClick={() => onChange(slot)}
          >
            {formatTime(slot.start_time)}
            {selected && <Check size={16} aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}
