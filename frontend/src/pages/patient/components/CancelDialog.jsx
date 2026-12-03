import { useState } from 'react';

import ConfirmDialog from '@/components/ConfirmDialog';
import TextField from '@/components/TextField';
import { useToast } from '@/components/toast-context';
import { cancelAppointment } from '@/pages/patient/api';
import { formatDate, formatTime } from '@/utils/format';

// Запись уже нельзя отменить: приём начался или её отменили/закрыли без нас.
const STALE_ERRORS = new Set(['too_late', 'invalid_status']);

/**
 * «Отменить запись?» с необязательной причиной. appointment = null — окно закрыто.
 * onDone — запись изменилась (отменена или оказалась уже неотменяемой): закрыть окно и перезагрузить.
 * Подключать с key={appointment?.id}, чтобы причина не переходила к следующей записи.
 */
export default function CancelDialog({ appointment, onClose, onDone }) {
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  async function confirm() {
    setLoading(true);
    try {
      await cancelAppointment(appointment.id, reason.trim());
      toast('Запись отменена');
      onDone();
    } catch (e) {
      toast(e.message, 'error');
      if (STALE_ERRORS.has(e.code)) onDone();
      else setLoading(false);
    }
  }

  return (
    <ConfirmDialog
      open={Boolean(appointment)}
      title="Отменить запись?"
      text={
        appointment &&
        `${appointment.service.name}, ${formatDate(appointment.slot.work_date)} в ${formatTime(appointment.slot.start_time)}`
      }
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
        hint="Необязательно — поможет нам стать лучше"
        maxLength={500}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
    </ConfirmDialog>
  );
}
