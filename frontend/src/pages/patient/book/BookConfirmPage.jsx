import { CalendarCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import { useAuth } from '@/auth/auth-context';
import Button from '@/components/Button';
import Card from '@/components/Card';
import ErrorMessage from '@/components/ErrorMessage';
import Notice from '@/components/Notice';
import Spinner from '@/components/Spinner';
import { useToast } from '@/components/toast-context';
import {
  bookAppointment,
  getClinic,
  getDoctor,
  getDoctorSlots,
  getServiceSlots,
  listServices,
} from '@/pages/patient/api';
import styles from '@/pages/patient/book/Book.module.css';
import BookingSteps from '@/pages/patient/book/BookingSteps';
import DoctorCard from '@/pages/patient/book/DoctorCard';
import { isId, isISODate } from '@/pages/patient/book/params';
import PatientLayout from '@/pages/patient/Layout';
import ServiceCard from '@/pages/patient/services/ServiceCard';
import { useGoBack } from '@/pages/patient/useGoBack';
import { formatDate, formatPhone, formatPrice, formatTime, fullName } from '@/utils/format';

// Время уже недоступно — вернуть к выбору времени со свежим списком.
const SLOT_GONE = new Set(['slot_unavailable', 'slot_in_past', 'slot_not_found']);
const none = () => Promise.resolve(null);

/**
 * Последний шаг записи — к врачу (?doctor=&date=&slot=) или на услугу без врача (?service=&date=&slot=).
 * Слот берём из свежего списка свободных: если его уже заняли, пациент узнает об этом до «Подтвердить».
 */
export default function BookConfirmPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const [params] = useSearchParams();
  const doctorId = params.get('doctor');
  const serviceId = params.get('service');
  const date = params.get('date');
  const slotParam = params.get('slot');
  const slotId = Number(slotParam);
  const isService = Boolean(serviceId);
  const ownerOk = isService ? isId(serviceId) : isId(doctorId);
  // Без врача/услуги или даты возвращать некуда — начинаем запись сначала.
  const valid = ownerOk && isISODate(date);
  const timePage = isService
    ? `/patient/services/time?service=${serviceId}&date=${date}`
    : `/patient/book/time?doctor=${doctorId}&date=${date}`;
  const goBack = useGoBack(timePage);

  const doctor = useApiData(valid && !isService ? () => getDoctor(doctorId) : none, [
    valid,
    doctorId,
    isService,
  ]);
  // Отдельного запроса «услуга по номеру» у пациента нет — берём из общего списка.
  const services = useApiData(valid && isService ? () => listServices() : none, [valid, isService]);
  const slots = useApiData(
    valid
      ? () =>
          isService ? getServiceSlots(serviceId, date, date) : getDoctorSlots(doctorId, date, date)
      : none,
    [valid, doctorId, serviceId, date],
  );
  const { data: clinic } = useApiData(getClinic, []);
  const [saving, setSaving] = useState(false);

  const service = services.data?.find((s) => String(s.id) === serviceId);
  const owner = isService ? service : doctor.data;
  const price = isService ? service?.price : doctor.data?.consultation_price;
  const slot = slots.data?.find((s) => s.id === slotId);
  if (!valid) return <Navigate to={isService ? '/patient/services' : '/patient/book'} replace />;
  // Слот не выбран вовсе — просто к выбору времени; выбранного нет среди свободных — его заняли.
  if (!isId(slotParam)) return <Navigate to={timePage} replace />;
  if (slots.data && !slot) return <Navigate to={timePage} replace state={{ slotTaken: true }} />;

  async function confirm() {
    setSaving(true);
    try {
      const appointment = await bookAppointment(
        slot.id,
        isService ? service.id : doctor.data.consultation_service_id,
      );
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

  const loading = doctor.loading || services.loading || slots.loading;
  const error = doctor.error ?? services.error ?? slots.error;
  const contact = user.phone ? formatPhone(user.phone) : user.email;

  return (
    <PatientLayout title="Подтвердите запись" subtitle="Проверьте данные приёма" onBack={goBack}>
      <div className={styles.column}>
        <BookingSteps step={3} title="Подтверждение" />
        {loading && <Spinner />}
        {error && (
          <ErrorMessage
            onRetry={() => {
              doctor.reload();
              services.reload();
              slots.reload();
            }}
          >
            {error.message}
          </ErrorMessage>
        )}
        {isService && services.data && !service && (
          <ErrorMessage title="Услуга не найдена">
            <Link to="/patient/services">Выбрать другую услугу</Link>
          </ErrorMessage>
        )}

        {owner && slot && (
          <>
            {isService ? <ServiceCard service={service} /> : <DoctorCard doctor={doctor.data} />}
            {isService && service.preparation && (
              <Notice title="Как подготовиться">{service.preparation}</Notice>
            )}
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
                  {clinic?.name ?? 'Эконом Клиника'} · {isService ? 'процедурный ' : ''}кабинет{' '}
                  {slot.cabinet}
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
                  <p className={styles.label}>Стоимость</p>
                  <p className={styles.muted}>Оплата в клинике после визита</p>
                </div>
                <p className={styles.total}>{formatPrice(price)}</p>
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
