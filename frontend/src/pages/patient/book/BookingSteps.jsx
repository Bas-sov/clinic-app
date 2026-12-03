import styles from '@/pages/patient/book/Book.module.css';

/** «Шаг 2 из 3 · Время» и три полоски прогресса, как в макете. */
export default function BookingSteps({ step, title, total = 3 }) {
  return (
    <div className={styles.steps}>
      <div className={styles.bars} aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < step ? styles.barDone : styles.bar} />
        ))}
      </div>
      <p className={styles.stepLabel}>
        Шаг {step} из {total} · {title}
      </p>
    </div>
  );
}
