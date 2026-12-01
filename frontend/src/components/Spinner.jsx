import styles from '@/components/Spinner.module.css';

export default function Spinner({ size = 24, label = 'Загрузка' }) {
  return (
    <span
      className={styles.spinner}
      style={{ width: size, height: size }}
      role="status"
      aria-label={label}
    />
  );
}
