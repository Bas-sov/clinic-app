import { Link } from 'react-router-dom';

import Badge from '@/components/Badge';
import Card from '@/components/Card';
import styles from '@/pages/doctor/components/QueueItem.module.css';
import { APPOINTMENT_STATUS, formatTime, fullName } from '@/utils/format';

/** Строка очереди врача: время, пациент, первичный/повторный приём, статус. «Сегодня» и «Месяц». */
export default function QueueItem({ appointment: a }) {
  const status = APPOINTMENT_STATUS[a.status];
  return (
    <Card as={Link} to={`/doctor/appointments/${a.id}`} className={styles.item}>
      <span className={styles.time}>{formatTime(a.slot.start_time)}</span>
      <div className={styles.info}>
        <p className={styles.name}>{fullName(a.patient)}</p>
        <p className={styles.muted}>
          {a.visit_type === 'repeat' ? 'Повторный приём' : 'Первичный приём'}
        </p>
      </div>
      <Badge tone={status.tone}>{status.label}</Badge>
    </Card>
  );
}
