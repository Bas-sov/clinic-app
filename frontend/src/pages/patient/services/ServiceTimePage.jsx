import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Button from '@/components/Button';
import Card from '@/components/Card';
import ErrorMessage from '@/components/ErrorMessage';
import Notice from '@/components/Notice';
import SlotPicker from '@/components/SlotPicker';
import { getClinic, getServiceSlots, listServices } from '@/pages/patient/api';
import styles from '@/pages/patient/book/Book.module.css';
import BookingSteps from '@/pages/patient/book/BookingSteps';
import PatientLayout from '@/pages/patient/Layout';
import ServiceCard from '@/pages/patient/services/ServiceCard';
import { useGoBack } from '@/pages/patient/useGoBack';
import { useParamsUpdate } from '@/pages/patient/useParamsUpdate';
import { monthEnd, todayISO } from '@/utils/format';

/** Шаг 2 записи на услугу: день и время на одном экране (?service=&month=&date=), как в макете. */
export default function ServiceTimePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params, update] = useParamsUpdate();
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
  const cabinet = slots.data?.find((s) => s.work_date === date)?.cabinet;

  function choose(changes) {
    update(changes);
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

        {service && (
          <>
            <ServiceCard service={service} />
            <SlotPicker
              month={month}
              minMonth={thisMonth}
              onMonthChange={(value) => choose({ month: value })}
              date={date}
              onDateChange={(value) => choose({ date: value })}
              slots={slots.data}
              loading={slots.loading}
              error={slots.error}
              onRetry={slots.reload}
              slotId={slotId}
              onSlotChange={(slot) => setSlotId(slot.id)}
            />
          </>
        )}

        {cabinet && (
          <Card>
            <p className={styles.doctorName}>
              {clinic?.name ?? 'Эконом Клиника'} · процедурный кабинет {cabinet}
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
