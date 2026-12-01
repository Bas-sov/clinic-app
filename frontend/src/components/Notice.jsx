import { Info } from 'lucide-react';

import styles from '@/components/Notice.module.css';

/** Памятка с иконкой: «Подготовьтесь к визиту», «Не сообщайте код другим». */
export default function Notice({ title, icon: Icon = Info, children }) {
  return (
    <div className={styles.notice}>
      <Icon size={18} className={styles.icon} aria-hidden="true" />
      <div className={styles.body}>
        {title && <p className={styles.title}>{title}</p>}
        {children && <div className={styles.text}>{children}</div>}
      </div>
    </div>
  );
}
