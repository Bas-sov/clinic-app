import { Link } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Badge from '@/components/Badge';
import Card from '@/components/Card';
import EmptyState from '@/components/EmptyState';
import ErrorMessage from '@/components/ErrorMessage';
import Spinner from '@/components/Spinner';
import { getDayQueue } from '@/pages/doctor/api';
import DoctorLayout from '@/pages/doctor/Layout';
import styles from '@/pages/doctor/TodayPage.module.css';
import { APPOINTMENT_STATUS, formatDate, formatTime, fullName, todayISO } from '@/utils/format';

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

      {data?.map((a) => {
        const status = APPOINTMENT_STATUS[a.status];
        return (
          <Card key={a.id} as={Link} to={`/doctor/appointments/${a.id}`} className={styles.item}>
            <span className={styles.time}>{formatTime(a.slot.start_time)}</span>
            <div className={styles.info}>
              <p className={styles.name}>{fullName(a.patient)}</p>
              <p className={styles.muted}>
                {a.visit_type === 'repeat' ? 'Повторный приём' : 'Первичный приём'}
              </p>
            </div>
            <Badge tone={status.tone}>{status.label}</Badge>
          </Card>
        );
      })}
    </DoctorLayout>
  );
}
