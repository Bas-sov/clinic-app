import { useApiData } from '@/api/useApiData';
import EmptyState from '@/components/EmptyState';
import ErrorMessage from '@/components/ErrorMessage';
import Spinner from '@/components/Spinner';
import { getDayQueue } from '@/pages/doctor/api';
import QueueItem from '@/pages/doctor/components/QueueItem';
import DoctorLayout from '@/pages/doctor/Layout';
import styles from '@/pages/doctor/TodayPage.module.css';
import { formatDate, todayISO } from '@/utils/format';

/**
 * Очередь пациентов на сегодня.
 * Это ОБРАЗЕЦ страницы: загрузка через useApiData → три состояния (загрузка, ошибка, пусто) → список.
 */
export default function TodayPage() {
  const today = todayISO();
  const { data, loading, error, reload } = useApiData(() => getDayQueue(today), [today]);

  return (
    <DoctorLayout title="Расписание на сегодня" subtitle={formatDate(today)}>
      {loading && (
        <div className={styles.center}>
          <Spinner />
        </div>
      )}
      {error && <ErrorMessage onRetry={reload}>{error.message}</ErrorMessage>}
      {data?.length === 0 && <EmptyState title="Сегодня записей нет" />}
      {data?.map((a) => (
        <QueueItem key={a.id} appointment={a} />
      ))}
    </DoctorLayout>
  );
}
