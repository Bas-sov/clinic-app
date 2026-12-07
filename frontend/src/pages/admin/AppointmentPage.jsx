import { CalendarClock, UserCheck, UserX, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Badge from '@/components/Badge';
import Button from '@/components/Button';
import Card from '@/components/Card';
import ConfirmDialog from '@/components/ConfirmDialog';
import ErrorMessage from '@/components/ErrorMessage';
import Spinner from '@/components/Spinner';
import TextField from '@/components/TextField';
import { useToast } from '@/components/toast-context';
import { cancelAppointment, getAppointment, markAttended, markNoShow } from '@/pages/admin/api';
import styles from '@/pages/admin/AppointmentPage.module.css';
import AdminLayout from '@/pages/admin/Layout';
import {
  APPOINTMENT_STATUS,
  CANCELED_BY,
  formatDate,
  formatPhone,
  formatPrice,
  formatTime,
  fullName,
  plural,
  shortName,
  slotStarted,
  todayISO,
} from '@/utils/format';

function Row({ label, children }) {
  return (
    <div className={styles.row}>
      <dt className={styles.muted}>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

const CANCEL_STALE = new Set(['invalid_status', 'appointment_not_found']);

function CancelDialog({ appointment, open, onClose, onDone }) {
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function confirm() {
    if (!reason.trim()) {
      setError('Укажите причину отмены');
      return;
    }
    setLoading(true);
    try {
      await cancelAppointment(appointment.id, reason.trim());
      toast('Запись отменена');
      onDone();
    } catch (e) {
      toast(e.message, 'error');
      setLoading(false);
      // Запись успели изменить без нас — закрыть окно и показать актуальный статус.
      // Остальное (нет сети) — окно остаётся открытым вместе с причиной, можно повторить.
      if (CANCEL_STALE.has(e.code)) onDone();
    }
  }

  return (
    <ConfirmDialog
      open={open}
      title="Отменить запись?"
      text={`${fullName(appointment.patient)} · ${formatDate(appointment.slot.work_date)} в ${formatTime(appointment.slot.start_time)}`}
      confirmLabel="Отменить запись"
      cancelLabel="Не отменять"
      danger
      loading={loading}
      onConfirm={confirm}
      onCancel={onClose}
    >
      <TextField
        as="textarea"
        label="Причина"
        hint="Пациент увидит её в своей записи"
        maxLength={500}
        value={reason}
        error={error}
        onChange={(e) => {
          setReason(e.target.value);
          setError(null);
        }}
      />
    </ConfirmDialog>
  );
}

const MARKS = {
  attended: {
    title: 'Пациент пришёл?',
    text: 'Запись будет завершена. Для анализа в медкарте появится строка со статусом «В работе».',
    confirmLabel: 'Пришёл',
    action: markAttended,
    success: 'Запись завершена',
  },
  'no-show': {
    title: 'Пациент не пришёл?',
    text: 'Запись получит статус «Не пришёл». Отменить это действие нельзя.',
    confirmLabel: 'Не пришёл',
    action: markNoShow,
    success: 'Отмечено: не пришёл',
  },
};

/**
 * Карточка записи у администратора. Кнопки — по тем же правилам, что проверяет сервер;
 * время внутри дня сверяет сервер (ответит «Время записи ещё не наступило»).
 */
export default function AppointmentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { data: a, loading, error, reload } = useApiData(() => getAppointment(id), [id]);
  const [dialog, setDialog] = useState(null); // 'cancel' | 'attended' | 'no-show' | null
  const [busy, setBusy] = useState(false);

  const goBack = () =>
    location.key === 'default'
      ? navigate(a ? `/admin?date=${a.slot.work_date}` : '/admin')
      : navigate(-1);
  const notFound = error?.status === 404 || error?.status === 422;

  const planned = a?.status === 'planned';
  const today = todayISO();
  // Перенос сервер принимает только до начала приёма (по часам клиники).
  const canReschedule = planned && !slotStarted(a.slot);
  const canMark = planned && a.slot.work_date <= today;

  async function mark(kind) {
    const { action, success } = MARKS[kind];
    setBusy(true);
    try {
      await action(a.id);
      toast(success);
    } catch (e) {
      toast(e.message, 'error');
    }
    setBusy(false);
    setDialog(null);
    reload();
  }

  const status = a && APPOINTMENT_STATUS[a.status];
  const p = a?.patient;

  return (
    <AdminLayout title="Запись" subtitle={a && `№ ${a.id}`} onBack={goBack}>
      <div className={styles.column}>
        {loading && <Spinner />}
        {error &&
          (notFound ? (
            <ErrorMessage title="Запись не найдена" />
          ) : (
            <ErrorMessage onRetry={reload}>{error.message}</ErrorMessage>
          ))}

        {a && (
          <>
            <Card>
              <p className={styles.name}>{fullName(p)}</p>
              <p className={styles.muted}>
                Медкарта № {p.medical_card_number}
                {p.age != null && ` · ${p.age} ${plural(p.age, ['год', 'года', 'лет'])}`}
              </p>
              {p.phone && (
                <a className={styles.phone} href={`tel:${p.phone}`}>
                  {formatPhone(p.phone)}
                </a>
              )}
            </Card>

            <Card>
              <div className={styles.head}>
                <p className={styles.title}>{a.service.name}</p>
                <Badge tone={status.tone}>{status.label}</Badge>
              </div>
              <dl className={styles.rows}>
                <Row label="Когда">
                  {formatDate(a.slot.work_date)}, {formatTime(a.slot.start_time)}–
                  {formatTime(a.slot.end_time)}
                </Row>
                <Row label="Врач">
                  {a.doctor
                    ? `${shortName(a.doctor)}, ${a.doctor.specialty.toLowerCase()}`
                    : 'Без врача (процедурный кабинет)'}
                </Row>
                <Row label="Кабинет">{a.slot.cabinet}</Row>
                <Row label="Стоимость">{formatPrice(a.price)}</Row>
                {a.status === 'canceled' && (
                  <Row label="Отменил">
                    {CANCELED_BY[a.canceled_by] ?? '—'}
                    {a.cancel_reason && `: ${a.cancel_reason}`}
                  </Row>
                )}
              </dl>
              {a.conclusion && (
                <>
                  <Card.Divider />
                  <p className={styles.muted}>Заключение</p>
                  <p className={styles.text}>{a.conclusion}</p>
                </>
              )}
            </Card>

            {planned && (
              <div className={styles.actions}>
                {canReschedule && (
                  <Button
                    as={Link}
                    to={`/admin/appointments/${a.id}/reschedule`}
                    variant="soft"
                    icon={CalendarClock}
                  >
                    Перенести
                  </Button>
                )}
                {canMark && !a.doctor && (
                  <Button icon={UserCheck} onClick={() => setDialog('attended')}>
                    Пришёл
                  </Button>
                )}
                {canMark && (
                  <Button variant="outline" icon={UserX} onClick={() => setDialog('no-show')}>
                    Не пришёл
                  </Button>
                )}
                <Button variant="danger" icon={XCircle} onClick={() => setDialog('cancel')}>
                  Отменить запись
                </Button>
              </div>
            )}

            {/* key — чтобы причина не оставалась после закрытия окна. */}
            <CancelDialog
              key={dialog === 'cancel' ? 'open' : 'closed'}
              appointment={a}
              open={dialog === 'cancel'}
              onClose={() => setDialog(null)}
              onDone={() => {
                setDialog(null);
                reload();
              }}
            />
            <ConfirmDialog
              open={dialog === 'attended' || dialog === 'no-show'}
              title={MARKS[dialog]?.title}
              text={MARKS[dialog]?.text}
              confirmLabel={MARKS[dialog]?.confirmLabel}
              cancelLabel="Назад"
              loading={busy}
              onConfirm={() => mark(dialog)}
              onCancel={() => setDialog(null)}
            />
          </>
        )}
      </div>
    </AdminLayout>
  );
}
