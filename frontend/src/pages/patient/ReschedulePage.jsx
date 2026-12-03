import { CalendarClock } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Button from '@/components/Button';
import ConfirmDialog from '@/components/ConfirmDialog';
import ErrorMessage from '@/components/ErrorMessage';
import SlotPicker from '@/components/SlotPicker';
import Spinner from '@/components/Spinner';
import { useToast } from '@/components/toast-context';
import {
  getAppointment,
  getDoctorSlots,
  getServiceSlots,
  rescheduleAppointment,
} from '@/pages/patient/api';
import styles from '@/pages/patient/AppointmentsPage.module.css';
import AppointmentCard from '@/pages/patient/components/AppointmentCard';
import PatientLayout from '@/pages/patient/Layout';
import { useGoBack } from '@/pages/patient/useGoBack';
import { useParamsUpdate } from '@/pages/patient/useParamsUpdate';
import { isISODate, monthFrom } from '@/pages/patient/book/params';
import { formatDate, formatTime, monthEnd, todayISO } from '@/utils/format';

const none = () => Promise.resolve(null);
// Время заняли или оно прошло — обновить слоты и выбрать заново.
const SLOT_GONE = new Set(['slot_unavailable', 'slot_in_past', 'same_slot']);
// Сама запись уже не переносится — вернуть в детали, там виден актуальный статус.
const STALE = new Set(['too_late', 'invalid_status']);
// Услугу скрыли из каталога: пациенту её слоты больше не отдаются.
const SERVICE_GONE = new Set(['service_not_found', 'service_requires_doctor']);

const when = (slot) => `${formatDate(slot.work_date)}, ${formatTime(slot.start_time)}`;

/**
 * Перенос записи (?month=&date=). Сервер разрешает только тот же врач или тот же кабинет без врача,
 * поэтому показываем только такие слоты. Подтверждение — окном: меняется лишь время.
 */
export default function ReschedulePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const detailPage = `/patient/medcard/appointments/${id}`;
  const goBack = useGoBack(detailPage);
  const location = useLocation();
  const [params, update] = useParamsUpdate();
  const date = isISODate(params.get('date')) ? params.get('date') : null;
  const thisMonth = todayISO().slice(0, 7);
  const month = monthFrom(params, date, thisMonth);

  const appointment = useApiData(() => getAppointment(id), [id]);
  const a = appointment.data;
  // То же правило, что у кнопки: адрес могли открыть вручную и для прошедшей записи.
  const canMove = a?.status === 'planned' && a.slot.work_date >= todayISO();

  const slots = useApiData(
    canMove
      ? () => {
          const from = `${month}-01`;
          const to = monthEnd(month);
          return a.doctor
            ? getDoctorSlots(a.doctor.id, from, to)
            : getServiceSlots(a.service.id, from, to).then((list) =>
                list.filter((s) => s.cabinet === a.slot.cabinet),
              );
        }
      : none,
    [canMove, a?.id, month],
  );
  const [slot, setSlot] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);

  function choose(changes) {
    update(changes);
    setSlot(null);
  }

  async function move() {
    setSaving(true);
    try {
      await rescheduleAppointment(a.id, slot.id);
      toast('Запись перенесена');
      // Назад — туда, откуда пришли (детали или список заново загрузятся с новым временем):
      // иначе в истории окажутся две страницы деталей подряд.
      if (location.key === 'default') navigate(detailPage, { replace: true });
      else navigate(-1);
    } catch (e) {
      toast(e.message, 'error');
      setSaving(false);
      setConfirming(false);
      if (SLOT_GONE.has(e.code)) {
        setSlot(null);
        slots.reload();
      } else if (STALE.has(e.code)) {
        navigate(detailPage, { replace: true });
      }
    }
  }

  const notFound = appointment.error?.status === 404 || appointment.error?.status === 422;
  const serviceGone = SERVICE_GONE.has(slots.error?.code);

  return (
    <PatientLayout title="Перенос записи" subtitle={a?.service.name} onBack={goBack}>
      <div className={styles.column}>
        {appointment.loading && <Spinner />}
        {appointment.error &&
          (notFound ? (
            <ErrorMessage title="Запись не найдена" />
          ) : (
            <ErrorMessage onRetry={appointment.reload}>{appointment.error.message}</ErrorMessage>
          ))}

        {a && !canMove && (
          <ErrorMessage title="Эту запись перенести нельзя">
            Переносить можно только предстоящие запланированные записи.{' '}
            <Link to={detailPage}>Открыть запись</Link>
          </ErrorMessage>
        )}

        {a && canMove && (
          <>
            <p className={styles.label}>Сейчас</p>
            <AppointmentCard appointment={a} compact />
            <p className={styles.label}>
              Новое время — {a.doctor ? 'у того же врача' : `в том же кабинете ${a.slot.cabinet}`}
            </p>

            {serviceGone ? (
              <ErrorMessage title="Перенос недоступен">
                Эта услуга сейчас не принимает записи. Обратитесь в клинику.
              </ErrorMessage>
            ) : (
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
                slotId={slot?.id}
                onSlotChange={setSlot}
              />
            )}

            <Button
              variant="main"
              block
              icon={CalendarClock}
              disabled={!slot}
              onClick={() => setConfirming(true)}
            >
              Перенести
            </Button>
          </>
        )}

        <ConfirmDialog
          open={confirming}
          title="Перенести запись?"
          text={a && slot && `${when(a.slot)} → ${when(slot)}`}
          confirmLabel="Перенести"
          cancelLabel="Не переносить"
          loading={saving}
          onConfirm={move}
          onCancel={() => setConfirming(false)}
        />
      </div>
    </PatientLayout>
  );
}
