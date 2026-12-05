import { CalendarPlus } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Badge from '@/components/Badge';
import Button from '@/components/Button';
import Card from '@/components/Card';
import EmptyState from '@/components/EmptyState';
import ErrorMessage from '@/components/ErrorMessage';
import Spinner from '@/components/Spinner';
import TextField from '@/components/TextField';
import { listAppointments } from '@/pages/admin/api';
import styles from '@/pages/admin/AppointmentsPage.module.css';
import AdminLayout from '@/pages/admin/Layout';
import { APPOINTMENT_STATUS, formatDate, formatTime, fullName, todayISO } from '@/utils/format';

// Сервер отдаёт не больше 100 записей за запрос — день загружаем постранично целиком.
const PAGE = 100;

async function loadDay(day) {
  const first = await listAppointments({ on_date: day, limit: PAGE });
  const items = [...first.items];
  while (items.length < first.total) {
    const next = await listAppointments({ on_date: day, limit: PAGE, offset: items.length });
    // Записи могли удалиться между запросами — не крутимся впустую.
    if (next.items.length === 0) break;
    items.push(...next.items);
  }
  return { items, total: items.length };
}

/** Записи на выбранный день (?date=). День в адресе — после возврата из карточки он сохраняется. */
export default function AppointmentsPage() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('date');
  const day = /^\d{4}-\d{2}-\d{2}$/.test(raw ?? '') ? raw : todayISO();
  const { data, loading, error, reload } = useApiData(() => loadDay(day), [day]);

  return (
    <AdminLayout title="Записи" subtitle={formatDate(day)}>
      <div className={styles.toolbar}>
        <TextField
          label="Дата"
          type="date"
          value={day}
          onChange={(e) => e.target.value && setParams({ date: e.target.value }, { replace: true })}
          className={styles.date}
        />
        <Button as={Link} to="/admin/appointments/new" variant="main" icon={CalendarPlus}>
          Записать
        </Button>
      </div>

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
          <Card key={a.id} as={Link} to={`/admin/appointments/${a.id}`} className={styles.item}>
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
