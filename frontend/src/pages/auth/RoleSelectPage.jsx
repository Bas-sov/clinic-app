import { Briefcase, ChevronRight, ClipboardList, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';

import styles from '@/pages/auth/RoleSelectPage.module.css';

const ROLES = [
  {
    to: '/login/patient',
    title: 'Я пациент',
    text: 'Записывайтесь на приём, просматривайте медицинскую карту',
    icon: UserRound,
  },
  {
    to: '/login/doctor',
    title: 'Я врач',
    text: 'Смотрите расписание, принимайте пациентов',
    icon: Briefcase,
  },
  {
    to: '/login/admin',
    title: 'Я администратор',
    text: 'Управляйте записями, врачами и прайсом',
    icon: ClipboardList,
  },
];

/** Стартовый экран «/»: выбор роли перед входом. */
export default function RoleSelectPage() {
  return (
    <div className={styles.page}>
      <main className={styles.panel}>
        <div className={styles.logo}>
          <span className={styles.mark} aria-hidden="true">
            +
          </span>
          <span className={styles.name}>
            Эконом
            <br />
            Клиника
          </span>
        </div>

        <h1 className={styles.title}>Добро пожаловать!</h1>
        <p className={styles.subtitle}>Пожалуйста, выберите, кто вы</p>

        <nav className={styles.roles} aria-label="Выбор роли">
          {ROLES.map(({ to, title, text, icon: Icon }) => (
            <Link key={to} to={to} className={styles.role}>
              <span className={styles.roleIcon} aria-hidden="true">
                <Icon size={20} />
              </span>
              <span className={styles.roleText}>
                <span className={styles.roleTitle}>{title}</span>
                <span className={styles.roleHint}>{text}</span>
              </span>
              <ChevronRight className={styles.chevron} size={18} aria-hidden="true" />
            </Link>
          ))}
        </nav>

        <p className={styles.footer}>Группа частных клиник «Эконом Клиника» © 2026</p>
      </main>
    </div>
  );
}
