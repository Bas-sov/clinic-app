import { CalendarClock } from 'lucide-react';
import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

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
} from '@/pages/admin/api';
import styles from '@/pages/admin/AppointmentPage.module.css';
import AdminLayout from '@/pages/admin/Layout';
import { formatDate, formatTime, fullName, monthEnd, todayISO } from '@/utils/format';

const none = () => Promise.resolve(null);
// Время заняли или оно прошло — обновить слоты и выбрать заново.
const SLOT_GONE = new Set(['slot_unavailable', 'slot_in_past', 'same_slot']);
// Саму запись уже не перенести — вернуть в карточку, там виден актуальный статус.
// Остальные ошибки (пересечение с другой записью пациента, нет сети) — остаёмся и выбираем заново.
const STALE = new Set(['too_late', 'invalid_status', 'appointment_not_found']);
// Услугу скрыли из каталога — её свободное время сервер больше не отдаёт.
const SERVICE_GONE = new Set(['service_not_found', 'service_requires_doctor']);

const when = (slot) => `${formatDate(slot.work_date)}, ${formatTime(slot.start_time)}`;

/** Перенос записи: только к тому же врачу или в тот же кабинет — другое сервер не примет. */
export default function ReschedulePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const cardPage = `/admin/appointments/${id}`;
  const thisMonth = todayISO().slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
  const [date, setDate] = useState(null);
  const [slot, setSlot] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);

  const appointment = useApiData(() => getAppointment(id), [id]);
  const a = appointment.data;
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

  const goBack = () => (location.key === 'default' ? navigate(cardPage) : navigate(-1));
  // Назад на карточку, откуда пришли: иначе в истории окажутся две карточки подряд.
  const backToCard = () =>
    location.key === 'default' ? navigate(cardPage, { replace: true }) : navigate(-1);

  async function move() {
    setSaving(true);
    try {
      await rescheduleAppointment(a.id, slot.id);
      toast('Запись перенесена');
      backToCard();
    } catch (e) {
      toast(e.message, 'error');
      setSaving(false);
      setConfirming(false);
      if (STALE.has(e.code)) {
        backToCard();
      } else if (SLOT_GONE.has(e.code)) {
        setSlot(null);
        slots.reload();
      }
    }
  }

  const notFound = appointment.error?.status === 404 || appointment.error?.status === 422;

  return (
    <AdminLayout title="Перенос записи" subtitle={a && fullName(a.patient)} onBack={goBack}>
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
            Переносить можно только предстоящие запланированные записи.
          </ErrorMessage>
        )}

        {a && canMove && (
          <>
            <p className={styles.label}>
              Сейчас: {a.service.name}, {when(a.slot)}. Новое время —{' '}
              {a.doctor ? 'у того же врача' : `в том же кабинете ${a.slot.cabinet}`}.
            </p>

            {SERVICE_GONE.has(slots.error?.code) ? (
              <ErrorMessage title="Перенос недоступен">
                Услуга скрыта из каталога, свободное время для неё не показывается. Запись можно
                отменить и записать пациента заново.
              </ErrorMessage>
            ) : (
              <SlotPicker
                month={month}
                minMonth={thisMonth}
                onMonthChange={(value) => {
                  setMonth(value);
                  setDate(null);
                  setSlot(null);
                }}
                date={date}
                onDateChange={(value) => {
                  setDate(value);
                  setSlot(null);
                }}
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
    </AdminLayout>
  );
}
