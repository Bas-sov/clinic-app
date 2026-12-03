import Card from '@/components/Card';
import styles from '@/pages/patient/book/Book.module.css';
import { formatPrice, fullName, plural } from '@/utils/format';

const initialsOf = (doctor) => `${doctor.last_name[0]}${doctor.first_name[0]}`;

/**
 * Врач для записи: инициалы вместо фото (фото в БД нет), специальность, стаж, цена.
 * onSelect — карточка становится кнопкой выбора; clinic — показать кабинет и адрес.
 */
export default function DoctorCard({ doctor, selected = false, onSelect, clinic }) {
  const experience = doctor.experience_years;
  const body = (
    <>
      <span className={styles.avatar} aria-hidden="true">
        {initialsOf(doctor)}
      </span>
      <span className={styles.doctorInfo}>
        <span className={styles.doctorName}>{fullName(doctor)}</span>
        <span className={styles.muted}>
          {doctor.specialty.name}
          {experience != null &&
            ` · стаж ${experience} ${plural(experience, ['год', 'года', 'лет'])}`}
        </span>
        {clinic && (
          <span className={styles.muted}>
            {clinic.name} · кабинет {doctor.cabinet ?? '—'}, {clinic.address}
          </span>
        )}
      </span>
      <span className={styles.price}>{formatPrice(doctor.consultation_price)}</span>
    </>
  );

  if (!onSelect) return <Card className={styles.doctor}>{body}</Card>;
  return (
    <Card
      as="button"
      type="button"
      className={[styles.doctor, styles.selectable, selected && styles.doctorSelected]
        .filter(Boolean)
        .join(' ')}
      aria-pressed={selected}
      onClick={onSelect}
    >
      {body}
    </Card>
  );
}
