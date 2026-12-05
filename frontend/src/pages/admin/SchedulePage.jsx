import { CalendarPlus, Lock, LockOpen, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Badge from '@/components/Badge';
import Button from '@/components/Button';
import Card from '@/components/Card';
import ConfirmDialog from '@/components/ConfirmDialog';
import EmptyState from '@/components/EmptyState';
import ErrorMessage from '@/components/ErrorMessage';
import Spinner from '@/components/Spinner';
import TextField from '@/components/TextField';
import { useToast } from '@/components/toast-context';
import { deleteSlot, listDoctors, listSlots, setSlotStatus } from '@/pages/admin/api';
import AdminLayout from '@/pages/admin/Layout';
import { NO_DOCTOR, ownerOptions, PROCEDURE_CABINET } from '@/pages/admin/schedule';
import styles from '@/pages/admin/SchedulePage.module.css';
import { formatDate, formatTime, todayISO } from '@/utils/format';

const none = () => Promise.resolve(null);

const SLOT_STATUS = {
  free: { label: 'Свободен', tone: 'success' },
  booked: { label: 'Занят', tone: 'neutral' },
  unavailable: { label: 'Закрыт', tone: 'danger' },
};

const slotTime = (s) => `${formatTime(s.start_time)}–${formatTime(s.end_time)}`;

/**
 * Расписание на день (?doctor=ID | none, &cabinet= для слотов без врача, &date=).
 * Занятые и прошедшие слоты сервер менять не даёт — у занятых кнопок нет, на прошедшие ответит ошибкой.
 */
export default function SchedulePage() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const owner = params.get('doctor') ?? '';
  const noDoctor = owner === NO_DOCTOR;
  const cabinet = params.get('cabinet') ?? PROCEDURE_CABINET;
  const rawDate = params.get('date');
  const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate ?? '') ? rawDate : todayISO();
  const ready = noDoctor ? Boolean(cabinet.trim()) : /^\d+$/.test(owner);

  const [busyId, setBusyId] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const doctors = useApiData(() => listDoctors({ limit: 100 }), []);
  const slots = useApiData(
    ready
      ? () =>
          listSlots({
            ...(noDoctor ? { cabinet: cabinet.trim() } : { doctor_id: owner }),
            date_from: date,
            date_to: date,
            limit: 100,
          }).then((page) =>
            // В кабинете могут принимать и врачи — без врача показываем только «свои» слоты.
            noDoctor ? page.items.filter((s) => s.doctor_id === null) : page.items,
          )
      : none,
    [ready, owner, cabinet, date],
  );

  function update(changes) {
    const next = { doctor: owner, cabinet, date, ...changes };
    if (next.doctor !== NO_DOCTOR) delete next.cabinet;
    if (!next.doctor) delete next.doctor;
    setParams(next, { replace: true });
  }

  async function run(slot, action, success) {
    setBusyId(slot.id);
    try {
      await action();
      toast(success);
    } catch (e) {
      toast(e.message, 'error');
    }
    setBusyId(null);
    setDeleting(null);
    slots.reload();
  }

  const createLink = `/admin/schedule/new?${new URLSearchParams(
    noDoctor ? { doctor: NO_DOCTOR, cabinet } : owner ? { doctor: owner } : {},
  )}`;
  const past = date < todayISO();

  return (
    <AdminLayout title="Расписание" subtitle={formatDate(date)}>
      <div className={styles.toolbar}>
        <TextField
          as="select"
          label="Чьё расписание"
          placeholder={doctors.loading ? 'Загрузка…' : 'Выберите врача или кабинет'}
          options={ownerOptions(doctors.data?.items)}
          value={owner}
          onChange={(e) => update({ doctor: e.target.value })}
          className={styles.owner}
        />
        {noDoctor && (
          <TextField
            label="Кабинет"
            value={cabinet}
            maxLength={20}
            onChange={(e) => update({ cabinet: e.target.value })}
            className={styles.cabinet}
          />
        )}
        <TextField
          label="Дата"
          type="date"
          value={date}
          onChange={(e) => e.target.value && update({ date: e.target.value })}
          className={styles.date}
        />
        <Button as={Link} to={createLink} variant="main" icon={CalendarPlus}>
          Создать слоты
        </Button>
      </div>

      {doctors.error && (
        <ErrorMessage onRetry={doctors.reload}>{doctors.error.message}</ErrorMessage>
      )}
      {!ready && !doctors.error && (
        <EmptyState title={noDoctor ? 'Укажите кабинет' : 'Выберите врача или кабинет'}>
          Покажем слоты на выбранный день.
        </EmptyState>
      )}
      {slots.loading && <Spinner />}
      {slots.error && <ErrorMessage onRetry={slots.reload}>{slots.error.message}</ErrorMessage>}
      {slots.data?.length === 0 && (
        <EmptyState title="На этот день слотов нет">
          Создайте их кнопкой «Создать слоты».
        </EmptyState>
      )}

      {slots.data?.map((s) => {
        const status = SLOT_STATUS[s.status];
        const busy = busyId === s.id;
        return (
          <Card key={s.id} className={styles.slot}>
            <span className={styles.time}>{slotTime(s)}</span>
            <span className={styles.muted}>каб. {s.cabinet}</span>
            <Badge tone={status.tone}>{status.label}</Badge>
            {!past && s.status !== 'booked' && (
              <div className={styles.actions}>
                {s.status === 'free' ? (
                  <Button
                    variant="outline"
                    icon={Lock}
                    loading={busy}
                    onClick={() =>
                      run(s, () => setSlotStatus(s.id, 'unavailable'), 'Слот закрыт для записи')
                    }
                  >
                    Закрыть
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    icon={LockOpen}
                    loading={busy}
                    onClick={() => run(s, () => setSlotStatus(s.id, 'free'), 'Слот открыт')}
                  >
                    Открыть
                  </Button>
                )}
                <Button
                  variant="danger"
                  icon={Trash2}
                  disabled={busy}
                  onClick={() => setDeleting(s)}
                >
                  Удалить
                </Button>
              </div>
            )}
          </Card>
        );
      })}
      {slots.data?.length > 0 && (
        <p className={styles.muted}>
          Свободно {slots.data.filter((s) => s.status === 'free').length} из {slots.data.length}.
          Занятые слоты меняются через запись: отмените или перенесите её в разделе «Записи».
        </p>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Удалить слот?"
        text={
          deleting &&
          `${formatDate(deleting.work_date)}, ${slotTime(deleting)}. Это действие нельзя отменить.`
        }
        confirmLabel="Удалить"
        cancelLabel="Не удалять"
        danger
        loading={Boolean(deleting) && busyId === deleting.id}
        onConfirm={() => run(deleting, () => deleteSlot(deleting.id), 'Слот удалён')}
        onCancel={() => setDeleting(null)}
      />
    </AdminLayout>
  );
}
