import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import styles from '@/pages/auth/AuthLayout.module.css';

/**
 * Рамка экранов входа: зелёная шапка (назад к выбору роли, «клиника · роль», заголовок)
 * и белая карточка с формой, наезжающая на шапку. На компьютере — та же карточка по центру.
 */
export default function AuthLayout({ roleLabel, title, subtitle, children }) {
  const navigate = useNavigate();

  return (
    <div className={styles.page}>
      <div className={styles.column}>
        <header className={styles.header}>
          <span className={styles.stars} aria-hidden="true" />
          <button
            type="button"
            className={styles.back}
            onClick={() => navigate('/')}
            aria-label="К выбору роли"
          >
            <ArrowLeft size={26} />
          </button>
          <p className={styles.context}>Эконом Клиника · {roleLabel}</p>
          <h1 className={styles.title}>{title}</h1>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </header>
        <main className={styles.card}>{children}</main>
      </div>
    </div>
  );
}
