import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Button from '@/components/Button';
import Card from '@/components/Card';
import ErrorMessage from '@/components/ErrorMessage';
import MonthCalendar from '@/components/MonthCalendar';
import Notice from '@/components/Notice';
import Spinner from '@/components/Spinner';
import TimeSlots from '@/components/TimeSlots';
import { getClinic, getServiceSlots, listServices } from '@/pages/patient/api';
import styles from '@/pages/patient/book/Book.module.css';
import BookingSteps from '@/pages/patient/book/BookingSteps';
import PatientLayout from '@/pages/patient/Layout';
import ServiceCard from '@/pages/patient/services/ServiceCard';
import { useGoBack } from '@/pages/patient/useGoBack';
import { formatDate, formatWeekday, monthEnd, plural, todayISO } from '@/utils/format';

/** Шаг 2 записи на услугу: день и время на одном экране (?service=&month=&date=), как в макете. */
export default function ServiceTimePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const serviceId = params.get('service');
  const date = params.get('date');
  const thisMonth = todayISO().slice(0, 7);
  const month = params.get('month') ?? date?.slice(0, 7) ?? thisMonth;
  const goBack = useGoBack(`/patient/services?service=${serviceId}`);

  const services = useApiData(() => listServices(), []);
  const slots = useApiData(
    () => getServiceSlots(serviceId, `${month}-01`, monthEnd(month)),
    [serviceId, month],
  );
  const { data: clinic } = useApiData(getClinic, []);
  const [slotId, setSlotId] = useState(null);
  const slotTaken = location.state?.slotTaken;

  const service = services.data?.find((s) => String(s.id) === serviceId);
  const available = new Set(slots.data?.map((s) => s.work_date));
  const daySlots = slots.data?.filter((s) => s.work_date === date) ?? [];

  function update(changes) {
    const next = Object.fromEntries(params);
    Object.entries(changes).forEach(([key, value]) => {
      if (value == null) delete next[key];
      else next[key] = value;
    });
    setParams(next, { replace: true });
    setSlotId(null);
  }

  return (
    <PatientLayout title="Дата и время" subtitle="Выберите удобное время" onBack={goBack}>
      <div className={styles.column}>
        <BookingSteps step={2} title="Дата и время" />
        {slotTaken && (
          <Notice title="Это время только что заняли">Выберите другое — список обновлён.</Notice>
        )}
        {services.error && (
          <ErrorMessage onRetry={services.reload}>{services.error.message}</ErrorMessage>
        )}
        {services.data && !service && (
          <ErrorMessage title="Услуга не найдена">
            <Link to="/patient/services">Выбрать другую услугу</Link>
          </ErrorMessage>
        )}
        {service && <ServiceCard service={service} />}

        {service && (
          <Card>
            <MonthCalendar
              month={month}
              minMonth={thisMonth}
              onMonthChange={(value) => update({ month: value })}
              available={available}
              value={date}
              onChange={(value) => update({ date: value })}
              loading={slots.loading}
            />
            {slots.error && (
              <ErrorMessage onRetry={slots.reload}>{slots.error.message}</ErrorMessage>
            )}
            {slots.data?.length === 0 && (
              <p className={styles.muted}>
                В этом месяце свободного времени нет — посмотрите следующий.
              </p>
            )}
          </Card>
        )}

        {service && date && (
          <Card>
            <div className={styles.row}>
              <div>
                <p className={styles.heading}>Свободное время</p>
                <p className={styles.muted}>
                  {formatDate(date)}, {formatWeekday(date)} · по часам клиники
                </p>
              </div>
              {slots.data && (
                <span className={styles.chip}>
                  {daySlots.length}{' '}
                  {plural(daySlots.length, ['свободный', 'свободных', 'свободных'])}
                </span>
              )}
            </div>
            {slots.loading && <Spinner />}
            {daySlots.length > 0 && (
              <TimeSlots slots={daySlots} value={slotId} onChange={(s) => setSlotId(s.id)} />
            )}
            {slots.data && daySlots.length === 0 && (
              <p className={styles.muted}>На этот день свободного времени не осталось.</p>
            )}
          </Card>
        )}

        {service && daySlots[0] && (
          <Card>
            <p className={styles.doctorName}>
              {clinic?.name ?? 'Эконом Клиника'} · процедурный кабинет {daySlots[0].cabinet}
            </p>
            {clinic && <p className={styles.muted}>{clinic.address}</p>}
          </Card>
        )}

        <Button
          variant="main"
          block
          icon={ArrowRight}
          disabled={!slotId}
          onClick={() =>
            navigate(`/patient/book/confirm?service=${serviceId}&date=${date}&slot=${slotId}`)
          }
        >
          Далее
        </Button>
      </div>
    </PatientLayout>
  );
}
