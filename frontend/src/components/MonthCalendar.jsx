import { ChevronLeft, ChevronRight } from 'lucide-react';

import styles from '@/components/MonthCalendar.module.css';
import { shiftMonth } from '@/utils/format';

const MONTHS = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
];
const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

const pad = (n) => String(n).padStart(2, '0');

/**
 * Календарь на месяц: выбрать можно только дни из available (Set из 'YYYY-MM-DD').
 * month — 'YYYY-MM'; minMonth — раньше листать нельзя. Неделя — с понедельника.
 */
export default function MonthCalendar({
  month,
  onMonthChange,
  minMonth,
  available,
  value,
  onChange,
  loading = false,
}) {
  const [y, m] = month.split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const offset = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const cells = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => `${month}-${pad(i + 1)}`),
  ];

  return (
    <div className={styles.calendar} aria-busy={loading || undefined}>
      <div className={styles.head}>
        <p className={styles.title}>
          {MONTHS[m - 1]} {y}
        </p>
        <div className={styles.arrows}>
          <button
            type="button"
            className={styles.arrow}
            onClick={() => onMonthChange(shiftMonth(month, -1))}
            disabled={minMonth && month <= minMonth}
            aria-label="Предыдущий месяц"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            className={styles.arrow}
            onClick={() => onMonthChange(shiftMonth(month, 1))}
            aria-label="Следующий месяц"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      <div className={styles.grid}>
        {WEEKDAYS.map((day) => (
          <span key={day} className={styles.weekday}>
            {day}
          </span>
        ))}
        {cells.map((date, i) =>
          date ? (
            <button
              key={date}
              type="button"
              className={[
                styles.day,
                available.has(date) && styles.available,
                date === value && styles.selected,
              ]
                .filter(Boolean)
                .join(' ')}
              disabled={!available.has(date)}
              aria-pressed={date === value}
              onClick={() => onChange(date)}
            >
              {Number(date.slice(8))}
            </button>
          ) : (
            <span key={`empty-${i}`} />
          ),
        )}
      </div>
    </div>
  );
}
