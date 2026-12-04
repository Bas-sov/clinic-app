import { useSearchParams } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Card from '@/components/Card';
import EmptyState from '@/components/EmptyState';
import ErrorMessage from '@/components/ErrorMessage';
import MonthCalendar from '@/components/MonthCalendar';
import Spinner from '@/components/Spinner';
import { getDayQueue, getMonthLoad } from '@/pages/doctor/api';
import QueueItem from '@/pages/doctor/components/QueueItem';
import DoctorLayout from '@/pages/doctor/Layout';
import styles from '@/pages/doctor/MonthPage.module.css';
import { formatDate, formatWeekday, plural, todayISO } from '@/utils/format';

const isMonth = (v) => /^\d{4}-(0[1-9]|1[0-2])$/.test(v ?? '');
const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v ?? '');

/**
 * Месячный график врача (?month=&date=): число записей по дням и очередь выбранного дня.
 * Выбор в адресе — «Назад» из приёма возвращает на тот же день. Листать можно и в прошлое.
 */
export default function MonthPage() {
  const [params, setParams] = useSearchParams();
  const date = isDate(params.get('date')) ? params.get('date') : todayISO();
  const month = isMonth(params.get('month')) ? params.get('month') : date.slice(0, 7);

  const load = useApiData(() => getMonthLoad(month), [month]);
  const day = useApiData(() => getDayQueue(date), [date]);
  const badges = Object.fromEntries((load.data ?? []).map((d) => [d.work_date, d.appointments]));
  const total = (load.data ?? []).reduce((sum, d) => sum + d.appointments, 0);

  const choose = (changes) => setParams({ month, date, ...changes }, { replace: true });

  return (
    <DoctorLayout
      title="Месячный график"
      subtitle={load.data && `${total} ${plural(total, ['запись', 'записи', 'записей'])} за месяц`}
    >
      <div className={styles.column}>
        <Card>
          <MonthCalendar
            month={month}
            onMonthChange={(value) => choose({ month: value })}
            badges={badges}
            value={date}
            onChange={(value) => choose({ date: value, month: value.slice(0, 7) })}
            loading={load.loading}
          />
          {load.error && <ErrorMessage onRetry={load.reload}>{load.error.message}</ErrorMessage>}
        </Card>

        <h2 className={styles.heading}>
          {formatDate(date)}, {formatWeekday(date)}
        </h2>
        {day.loading && <Spinner />}
        {day.error && <ErrorMessage onRetry={day.reload}>{day.error.message}</ErrorMessage>}
        {day.data?.length === 0 && <EmptyState title="В этот день записей нет" />}
        {day.data?.map((a) => (
          <QueueItem key={a.id} appointment={a} />
        ))}
      </div>
    </DoctorLayout>
  );
}
