import styles from '@/components/Badge.module.css';

/** Бейдж статуса. tone: success (зелёный), neutral (серый), danger (красный). */
export default function Badge({ tone = 'success', children }) {
  return <span className={`${styles.badge} ${styles[tone]}`}>{children}</span>;
}
