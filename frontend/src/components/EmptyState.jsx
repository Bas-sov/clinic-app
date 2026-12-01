import { Inbox } from 'lucide-react';

import styles from '@/components/StateMessage.module.css';

/** «Ничего нет»: пустой список записей, документов и т. п. */
export default function EmptyState({ title, icon: Icon = Inbox, children, action }) {
  return (
    <div className={styles.box}>
      <Icon size={32} className={styles.icon} aria-hidden="true" />
      <p className={styles.title}>{title}</p>
      {children && <p className={styles.text}>{children}</p>}
      {action}
    </div>
  );
}
