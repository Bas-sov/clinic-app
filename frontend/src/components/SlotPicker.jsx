import Card from '@/components/Card';
import ErrorMessage from '@/components/ErrorMessage';
import MonthCalendar from '@/components/MonthCalendar';
import styles from '@/components/SlotPicker.module.css';
import Spinner from '@/components/Spinner';
import TimeSlots from '@/components/TimeSlots';
import { formatDate, formatWeekday, plural } from '@/utils/format';

/**
 * Выбор дня и времени в одном блоке: календарь месяца + свободное время выбранного дня.
 * Только отображает: слоты месяца (slots) загружает страница — у врача, услуги или кабинета.
 * month — 'YYYY-MM', date — 'YYYY-MM-DD' | null, slotId — выбранный слот | null.
 */
export default function SlotPicker({
  month,
  minMonth,
  onMonthChange,
  date,
  onDateChange,
  slots,
  loading = false,
  error = null,
  onRetry,
  slotId,
  onSlotChange,
}) {
  const available = new Set(slots?.map((s) => s.work_date));
  const daySlots = slots?.filter((s) => s.work_date === date) ?? [];

  return (
    <>
      <Card>
        <MonthCalendar
          month={month}
          minMonth={minMonth}
          onMonthChange={onMonthChange}
          available={available}
          value={date}
          onChange={onDateChange}
          loading={loading}
        />
        {error && <ErrorMessage onRetry={onRetry}>{error.message}</ErrorMessage>}
        {slots?.length === 0 && (
          <p className={styles.muted}>
            В этом месяце свободного времени нет — посмотрите следующий.
          </p>
        )}
      </Card>

      {date && (
        <Card>
          <div className={styles.head}>
            <div>
              <p className={styles.title}>Свободное время</p>
              <p className={styles.muted}>
                {formatDate(date)}, {formatWeekday(date)} · по часам клиники
              </p>
            </div>
            {slots && (
              <span className={styles.chip}>
                {daySlots.length} {plural(daySlots.length, ['свободный', 'свободных', 'свободных'])}
              </span>
            )}
          </div>
          {loading && <Spinner />}
          {daySlots.length > 0 && (
            <TimeSlots slots={daySlots} value={slotId} onChange={onSlotChange} />
          )}
          {slots && daySlots.length === 0 && (
            <p className={styles.muted}>На этот день свободного времени не осталось.</p>
          )}
        </Card>
      )}
    </>
  );
}
