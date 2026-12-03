import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Button from '@/components/Button';
import Card from '@/components/Card';
import EmptyState from '@/components/EmptyState';
import ErrorMessage from '@/components/ErrorMessage';
import Notice from '@/components/Notice';
import Spinner from '@/components/Spinner';
import TimeSlots from '@/components/TimeSlots';
import { getClinic, getDoctor, getDoctorSlots } from '@/pages/patient/api';
import styles from '@/pages/patient/book/Book.module.css';
import BookingSteps from '@/pages/patient/book/BookingSteps';
import DoctorCard from '@/pages/patient/book/DoctorCard';
import { isId, isISODate } from '@/pages/patient/book/params';
import PatientLayout from '@/pages/patient/Layout';
import { useFlashState } from '@/pages/patient/useFlashState';
import { useGoBack } from '@/pages/patient/useGoBack';

const none = () => Promise.resolve(null);
import { formatDate, formatPrice, formatWeekday, plural } from '@/utils/format';

/** Шаг 2 записи: свободное время у врача на выбранный день (?doctor=&date=). */
export default function BookTimePage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const doctorId = params.get('doctor');
  const date = params.get('date');
  const valid = isId(doctorId) && isISODate(date);
  const goBack = useGoBack(`/patient/book`);

  const doctor = useApiData(valid ? () => getDoctor(doctorId) : none, [valid, doctorId]);
  const slots = useApiData(valid ? () => getDoctorSlots(doctorId, date, date) : none, [
    valid,
    doctorId,
    date,
  ]);
  const { data: clinic } = useApiData(getClinic, []);
  const [slotId, setSlotId] = useState(null);
  // Сюда возвращает подтверждение, если выбранное время успели занять.
  const slotTaken = useFlashState('slotTaken');

  // Старая закладка или адрес, набранный вручную, — начинаем запись сначала.
  if (!valid) return <Navigate to="/patient/book" replace />;

  const changeLink = doctor.data
    ? `/patient/book?specialty=${doctor.data.specialty.id}&doctor=${doctorId}&date=${date}`
    : '/patient/book';
  const count = slots.data?.length ?? 0;

  return (
    <PatientLayout title="Время приёма" subtitle="Выберите удобное время" onBack={goBack}>
      <div className={styles.column}>
        <BookingSteps step={2} title="Время" />
        {slotTaken && (
          <Notice title="Это время только что заняли">Выберите другое — список обновлён.</Notice>
        )}

        {doctor.error && (
          <ErrorMessage onRetry={doctor.reload}>{doctor.error.message}</ErrorMessage>
        )}
        {doctor.data && <DoctorCard doctor={doctor.data} clinic={clinic} />}

        <Card>
          <div className={styles.row}>
            <div>
              <p className={styles.date}>{formatDate(date)}</p>
              <p className={styles.muted}>{formatWeekday(date)} · время указано по часам клиники</p>
            </div>
            {slots.data && (
              <span className={styles.chip}>
                {count} {plural(count, ['интервал', 'интервала', 'интервалов'])}
              </span>
            )}
          </div>
          {slots.loading && <Spinner />}
          {slots.error && <ErrorMessage onRetry={slots.reload}>{slots.error.message}</ErrorMessage>}
          {slots.data && count === 0 && (
            <EmptyState
              title="На этот день свободного времени не осталось"
              action={
                <Button as={Link} to={changeLink} variant="outline">
                  Выбрать другой день
                </Button>
              }
            />
          )}
          {count > 0 && (
            <TimeSlots slots={slots.data} value={slotId} onChange={(s) => setSlotId(s.id)} />
          )}
        </Card>

        <Link to={changeLink} className={styles.link}>
          Изменить врача или дату
        </Link>

        <Button
          variant="main"
          block
          icon={ArrowRight}
          disabled={!slotId}
          onClick={() =>
            navigate(`/patient/book/confirm?doctor=${doctorId}&date=${date}&slot=${slotId}`)
          }
        >
          Далее
        </Button>
        {doctor.data && (
          <p className={styles.summary}>
            Стоимость приёма · {formatPrice(doctor.data.consultation_price)}
          </p>
        )}
      </div>
    </PatientLayout>
  );
}
