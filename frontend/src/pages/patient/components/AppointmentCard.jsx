import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

import Badge from '@/components/Badge';
import Card from '@/components/Card';
import styles from '@/pages/patient/components/AppointmentCard.module.css';
import {
  APPOINTMENT_STATUS,
  formatDate,
  formatPrice,
  formatTime,
  SERVICE_CATEGORY,
  shortName,
  todayISO,
} from '@/utils/format';

/**
 * Карточка записи по макету «Мои записи». Одна на список, детали и главную.
 * to — сведения становятся ссылкой (кнопки в children остаются вне ссылки).
 * compact — без места и цены (главная). clinic — { name, address } из GET /clinic.
 */
export default function AppointmentCard({ appointment, clinic, to, compact = false, children }) {
  const { service, slot, doctor, status, price } = appointment;
  // Незакрытая запись с прошедшей датой — не «Запланирована»: пациента это собьёт с толку.
  const overdue = status === 'planned' && slot.work_date < todayISO();
  const badge = overdue ? { label: 'Время прошло', tone: 'neutral' } : APPOINTMENT_STATUS[status];
  const Info = to ? Link : 'div';

  return (
    <Card className={styles.card}>
      <Info {...(to ? { to } : {})} className={styles.info}>
        <span className={styles.top}>
          <span className={styles.category}>{SERVICE_CATEGORY[service.category]}</span>
          <Badge tone={badge.tone}>{badge.label}</Badge>
        </span>
        <span className={styles.title}>{service.name}</span>
        <span className={styles.when}>
          {formatDate(slot.work_date)} · {formatTime(slot.start_time)}
        </span>
        <span className={styles.meta}>
          {service.duration_minutes} мин
          {doctor && ` · ${shortName(doctor)}, ${doctor.specialty.toLowerCase()}`}
        </span>
        {!compact && (
          <>
            <hr className={styles.divider} />
            <span className={styles.place}>
              {clinic?.name ?? 'Эконом Клиника'} · кабинет {slot.cabinet}
            </span>
            {clinic && <span className={styles.meta}>{clinic.address}</span>}
            <span className={styles.price}>{formatPrice(price)}</span>
          </>
        )}
        {to && <ChevronRight className={styles.chevron} size={18} aria-hidden="true" />}
      </Info>
      {children}
    </Card>
  );
}
