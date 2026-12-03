import { CalendarCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import { useAuth } from '@/auth/auth-context';
import Button from '@/components/Button';
import Card from '@/components/Card';
import ErrorMessage from '@/components/ErrorMessage';
import Spinner from '@/components/Spinner';
import { useToast } from '@/components/toast-context';
import { bookAppointment, getClinic, getDoctor, getDoctorSlots } from '@/pages/patient/api';
import styles from '@/pages/patient/book/Book.module.css';
import BookingSteps from '@/pages/patient/book/BookingSteps';
import DoctorCard from '@/pages/patient/book/DoctorCard';
import PatientLayout from '@/pages/patient/Layout';
import { useGoBack } from '@/pages/patient/useGoBack';
import { formatDate, formatPhone, formatPrice, formatTime, fullName } from '@/utils/format';

// Время уже недоступно — вернуть к выбору времени со свежим списком.
const SLOT_GONE = new Set(['slot_unavailable', 'slot_in_past', 'slot_not_found']);

/**
 * Шаг 3 записи (?doctor=&date=&slot=). Слот берём из свежего списка свободных:
 * если его уже заняли, пациент узнает об этом до нажатия «Подтвердить».
 */
export default function BookConfirmPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const [params] = useSearchParams();
  const doctorId = params.get('doctor');
  const date = params.get('date');
  const slotId = Number(params.get('slot'));
  const timePage = `/patient/book/time?doctor=${doctorId}&date=${date}`;
  const goBack = useGoBack(timePage);

  const doctor = useApiData(() => getDoctor(doctorId), [doctorId]);
  const slots = useApiData(() => getDoctorSlots(doctorId, date, date), [doctorId, date]);
  const { data: clinic } = useApiData(getClinic, []);
  const [saving, setSaving] = useState(false);

  const slot = slots.data?.find((s) => s.id === slotId);
  if (slots.data && !slot) return <Navigate to={timePage} replace state={{ slotTaken: true }} />;

  async function confirm() {
    setSaving(true);
    try {
      const appointment = await bookAppointment(slot.id, doctor.data.consultation_service_id);
      toast('Вы записаны');
      // replace: «Назад» из деталей не должен вести на уже выполненное подтверждение.
      navigate(`/patient/medcard/appointments/${appointment.id}`, { replace: true });
    } catch (e) {
      if (SLOT_GONE.has(e.code)) {
        navigate(timePage, { replace: true, state: { slotTaken: true } });
        return;
      }
      toast(e.message, 'error');
      setSaving(false);
    }
  }

  const error = doctor.error ?? slots.error;
  const contact = user.phone ? formatPhone(user.phone) : user.email;

  return (
    <PatientLayout title="Подтвердите запись" subtitle="Проверьте данные приёма" onBack={goBack}>
      <div className={styles.column}>
        <BookingSteps step={3} title="Подтверждение" />
        {(doctor.loading || slots.loading) && <Spinner />}
        {error && (
          <ErrorMessage
            onRetry={() => {
              doctor.reload();
              slots.reload();
            }}
          >
            {error.message}
          </ErrorMessage>
        )}

        {doctor.data && slot && (
          <>
            <DoctorCard doctor={doctor.data} />
            <Card>
              <div>
                <p className={styles.label}>Дата и время</p>
                <p className={styles.date}>
                  {formatDate(slot.work_date)} · {formatTime(slot.start_time)}
                </p>
              </div>
              <Card.Divider />
              <div>
                <p className={styles.label}>Где</p>
                <p>
                  {clinic?.name ?? 'Эконом Клиника'} · кабинет {slot.cabinet}
                </p>
                {clinic && <p className={styles.muted}>{clinic.address}</p>}
              </div>
              <Card.Divider />
              <div>
                <p className={styles.label}>Пациент</p>
                <p>{fullName(user)}</p>
                {contact && <p className={styles.muted}>{contact}</p>}
              </div>
              <Card.Divider />
              <div className={styles.row}>
                <div>
                  <p className={styles.label}>Стоимость приёма</p>
                  <p className={styles.muted}>Оплата в клинике после приёма</p>
                </div>
                <p className={styles.total}>{formatPrice(doctor.data.consultation_price)}</p>
              </div>
            </Card>

            <Link to={timePage} className={styles.link}>
              Изменить время
            </Link>
            <Button variant="main" block icon={CalendarCheck} loading={saving} onClick={confirm}>
              Подтвердить
            </Button>
            <p className={styles.summary}>
              После подтверждения запись появится в разделе «Мои записи».
            </p>
          </>
        )}
      </div>
    </PatientLayout>
  );
}
