import { CircleAlert } from 'lucide-react';

import Button from '@/components/Button';
import styles from '@/components/StateMessage.module.css';

/** Ошибка загрузки с кнопкой «Повторить». */
export default function ErrorMessage({ title = 'Не удалось загрузить данные', children, onRetry }) {
  return (
    <div className={styles.box} role="alert">
      <CircleAlert size={32} className={`${styles.icon} ${styles.danger}`} aria-hidden="true" />
      <p className={styles.title}>{title}</p>
      {children && <p className={styles.text}>{children}</p>}
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          Повторить
        </Button>
      )}
    </div>
  );
}
