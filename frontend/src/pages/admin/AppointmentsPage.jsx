import { useState } from 'react';

import { useApiData } from '@/api/useApiData';
import Badge from '@/components/Badge';
import Card from '@/components/Card';
import EmptyState from '@/components/EmptyState';
import ErrorMessage from '@/components/ErrorMessage';
import Spinner from '@/components/Spinner';
import TextField from '@/components/TextField';
import { listAppointments } from '@/pages/admin/api';
import styles from '@/pages/admin/AppointmentsPage.module.css';
import AdminLayout from '@/pages/admin/Layout';
import { APPOINTMENT_STATUS, formatDate, formatTime, fullName, todayISO } from '@/utils/format';

/**
 * Записи на выбранный день.
 * Это ОБРАЗЕЦ страницы: фильтр → useApiData с зависимостью от фильтра → состояния → список.
 */
export default function AppointmentsPage() {
  const [day, setDay] = useState(todayISO());
  const { data, loading, error, reload } = useApiData(
    () => listAppointments({ on_date: day, limit: 100 }),
    [day],
  );

  return (
    <AdminLayout title="Записи" subtitle={formatDate(day)}>
      <TextField
        label="Дата"
        type="date"
        value={day}
        onChange={(e) => e.target.value && setDay(e.target.value)}
        className={styles.date}
      />

      {loading && (
        <div className={styles.center}>
          <Spinner />
        </div>
      )}
      {error && <ErrorMessage onRetry={reload}>{error.message}</ErrorMessage>}
      {data?.items.length === 0 && <EmptyState title="На этот день записей нет" />}

      {data?.items.map((a) => {
        const status = APPOINTMENT_STATUS[a.status];
        return (
          <Card key={a.id} className={styles.item}>
            <span className={styles.time}>{formatTime(a.slot.start_time)}</span>
            <div className={styles.info}>
              <p className={styles.name}>{fullName(a.patient)}</p>
              <p className={styles.muted}>
                {a.service.name} · каб. {a.slot.cabinet}
                {a.doctor && ` · ${a.doctor.last_name}`}
              </p>
            </div>
            <Badge tone={status.tone}>{status.label}</Badge>
          </Card>
        );
      })}
      {data && <p className={styles.muted}>Всего записей: {data.total}</p>}
    </AdminLayout>
  );
}
