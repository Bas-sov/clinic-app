import { CalendarPlus, Pencil } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Button from '@/components/Button';
import EmptyState from '@/components/EmptyState';
import ErrorMessage from '@/components/ErrorMessage';
import Notice from '@/components/Notice';
import Spinner from '@/components/Spinner';
import Tabs from '@/components/Tabs';
import { getClinic, listAppointments } from '@/pages/patient/api';
import styles from '@/pages/patient/AppointmentsPage.module.css';
import AppointmentCard from '@/pages/patient/components/AppointmentCard';
import CancelDialog from '@/pages/patient/components/CancelDialog';
import PatientLayout from '@/pages/patient/Layout';

// Больше сервер за раз не отдаёт (limit ≤ 100); у одного пациента столько почти не бывает.
const LIMIT = 100;
const TABS = [
  { value: 'upcoming', label: 'Предстоящие' },
  { value: 'past', label: 'Прошедшие' },
];

/** Мои записи. Вкладка — в адресе (?tab=past), чтобы «Назад» из деталей вёл на неё же. */
export default function AppointmentsPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'past' ? 'past' : 'upcoming';
  const {
    data: loaded,
    loading,
    error,
    reload,
  } = useApiData(
    () => listAppointments(tab, { limit: LIMIT }).then((page) => ({ ...page, tab })),
    [tab],
  );
  // Пока грузится новая вкладка, useApiData отдаёт данные прежней — их не показываем:
  // кнопки и плашки зависят от вкладки. Перезагрузку той же вкладки (после отмены) не прячем.
  const data = loaded?.tab === tab ? loaded : null;
  const { data: clinic } = useApiData(getClinic, []);
  const [canceling, setCanceling] = useState(null);

  return (
    <PatientLayout
      title="Мои записи"
      subtitle="Предстоящие и прошедшие приёмы"
      onBack={() => navigate('/patient/medcard')}
    >
      <Tabs
        label="Какие записи показать"
        items={TABS}
        value={tab}
        onChange={(value) => setParams(value === 'past' ? { tab: 'past' } : {}, { replace: true })}
      />

      {loading && <Spinner />}
      {error && <ErrorMessage onRetry={reload}>{error.message}</ErrorMessage>}
      {data?.items.length === 0 &&
        (tab === 'upcoming' ? (
          <EmptyState
            title="Предстоящих записей нет"
            action={
              <Button as={Link} to="/patient/book" variant="main" icon={CalendarPlus}>
                Записаться на приём
              </Button>
            }
          />
        ) : (
          <EmptyState title="Прошедших записей пока нет" />
        ))}

      {data?.items.map((appointment) => (
        <AppointmentCard
          key={appointment.id}
          appointment={appointment}
          clinic={clinic}
          to={`/patient/medcard/appointments/${appointment.id}`}
        >
          {tab === 'upcoming' && appointment.service.preparation && (
            <Notice title="Подготовьтесь к визиту">{appointment.service.preparation}</Notice>
          )}
          {/* В «Прошедших» бывают незакрытые planned — их уже не перенести и не отменить. */}
          {tab === 'upcoming' && appointment.status === 'planned' && (
            <>
              <Button
                as={Link}
                to={`/patient/medcard/appointments/${appointment.id}/reschedule`}
                variant="soft"
                icon={Pencil}
                block
              >
                Изменить запись
              </Button>
              <Button variant="danger" block onClick={() => setCanceling(appointment)}>
                Отменить запись
              </Button>
            </>
          )}
        </AppointmentCard>
      ))}

      {data && data.total > data.items.length && (
        <p className={styles.note}>
          Показаны {tab === 'upcoming' ? 'ближайшие' : 'последние'} {data.items.length} записей.
        </p>
      )}
      {tab === 'upcoming' && data?.items.length > 0 && (
        <p className={styles.note}>
          Отменить визит можно до начала приёма. Медицинские документы останутся в медкарте.
        </p>
      )}

      <CancelDialog
        key={canceling?.id}
        appointment={canceling}
        onClose={() => setCanceling(null)}
        onDone={() => {
          setCanceling(null);
          reload();
        }}
      />
    </PatientLayout>
  );
}
