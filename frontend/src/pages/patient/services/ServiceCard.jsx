import Card from '@/components/Card';
import styles from '@/pages/patient/book/Book.module.css';
import { formatPrice } from '@/utils/format';

/** Услуга без врача: название, длительность, цена. onSelect — карточка становится кнопкой выбора. */
export default function ServiceCard({ service, selected = false, onSelect }) {
  const body = (
    <>
      <span className={styles.doctorInfo}>
        <span className={styles.doctorName}>{service.name}</span>
        <span className={styles.muted}>
          {service.duration_minutes} мин · без первичной консультации
        </span>
      </span>
      <span className={styles.price}>{formatPrice(service.price)}</span>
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
