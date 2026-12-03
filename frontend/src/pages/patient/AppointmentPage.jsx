import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Button from '@/components/Button';
import Card from '@/components/Card';
import ErrorMessage from '@/components/ErrorMessage';
import Notice from '@/components/Notice';
import Spinner from '@/components/Spinner';
import { getAppointment, getClinic } from '@/pages/patient/api';
import styles from '@/pages/patient/AppointmentsPage.module.css';
import AppointmentCard from '@/pages/patient/components/AppointmentCard';
import CancelDialog from '@/pages/patient/components/CancelDialog';
import PatientLayout from '@/pages/patient/Layout';
import { formatDate, todayISO } from '@/utils/format';

/** Детали записи: заключение и рецепты у прошедших, причина у отменённых, отмена у запланированных. */
export default function AppointmentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { data: appointment, loading, error, reload } = useApiData(() => getAppointment(id), [id]);
  const { data: clinic } = useApiData(getClinic, []);
  const [canceling, setCanceling] = useState(false);

  // Время слота — по часам клиники, а часовой пояс телефона может быть другим. Поэтому
  // сравниваем только даты; «приём уже начался» в тот же день проверит сервер (too_late).
  const canCancel = appointment?.status === 'planned' && appointment.slot.work_date >= todayISO();
  // Нечисловой адрес сервер отклоняет с 422 — для пациента это та же «запись не найдена».
  const notFound = error?.status === 404 || error?.status === 422;

  // Открыли по прямой ссылке — «Назад» ведёт в список, а не прочь из приложения.
  const goBack = () =>
    location.key === 'default' ? navigate('/patient/medcard/appointments') : navigate(-1);

  return (
    <PatientLayout title="Запись" subtitle={appointment?.service.name} onBack={goBack}>
      {loading && <Spinner />}
      {error &&
        (notFound ? (
          <ErrorMessage title="Запись не найдена">
            Возможно, ссылка устарела. Все ваши записи — в разделе «Мои записи».
          </ErrorMessage>
        ) : (
          <ErrorMessage onRetry={reload}>{error.message}</ErrorMessage>
        ))}

      {appointment && (
        <>
          <AppointmentCard appointment={appointment} clinic={clinic}>
            {canCancel && appointment.service.preparation && (
              <Notice title="Подготовьтесь к визиту">{appointment.service.preparation}</Notice>
            )}
            {canCancel && (
              <>
                <Button
                  as={Link}
                  to={`/patient/medcard/appointments/${appointment.id}/reschedule`}
                  variant="soft"
                  icon={Pencil}
                  block
                >
                  Изменить запись
                </Button>
                <Button variant="danger" block onClick={() => setCanceling(true)}>
                  Отменить запись
                </Button>
              </>
            )}
          </AppointmentCard>

          {appointment.status === 'canceled' && (
            <Card>
              <p className={styles.heading}>Запись отменена</p>
              <p className={styles.label}>
                {appointment.canceled_by === 'patient'
                  ? 'Вы отменили эту запись'
                  : 'Запись отменил администратор клиники'}
              </p>
              {appointment.cancel_reason && (
                <p className={styles.text}>Причина: {appointment.cancel_reason}</p>
              )}
            </Card>
          )}

          {appointment.conclusion && (
            <Card>
              <p className={styles.heading}>Заключение врача</p>
              <p className={styles.text}>{appointment.conclusion}</p>
            </Card>
          )}

          {appointment.prescriptions.length > 0 && (
            <Card>
              <p className={styles.heading}>Рецепты</p>
              {appointment.prescriptions.map((p, index) => (
                <div key={p.id} className={styles.prescription}>
                  {index > 0 && <Card.Divider />}
                  <p className={styles.medicine}>{p.medicine}</p>
                  {p.dosage && <p>{p.dosage}</p>}
                  {p.instructions && <p className={styles.text}>{p.instructions}</p>}
                  {p.valid_until && (
                    <p className={styles.label}>Действует до {formatDate(p.valid_until)}</p>
                  )}
                </div>
              ))}
            </Card>
          )}

          <CancelDialog
            key={String(canceling)}
            appointment={canceling ? appointment : null}
            onClose={() => setCanceling(false)}
            onDone={() => {
              setCanceling(false);
              reload();
            }}
          />
        </>
      )}
    </PatientLayout>
  );
}
