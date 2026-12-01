import { ArrowLeft, LogOut } from 'lucide-react';
import { NavLink } from 'react-router-dom';

import styles from '@/components/AppShell.module.css';

const CLINIC_NAME = 'Эконом Клиника';

function initialsOf(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

/**
 * Общий каркас экранов для всех ролей.
 * Телефон: зелёная шапка (назад, «клиника · роль», заголовок, подзаголовок) + нижнее меню.
 * Компьютер (от 1024px): белая шапка с логотипом и пользователем, боковое меню, заголовок страницы.
 *
 * menu: [{ to, label, icon, end }] — пункты меню роли (передаёт Layout роли).
 * onLogout — кнопка «Выйти» в шапке компьютера; на телефоне выход — на странице профиля роли.
 */
export default function AppShell({
  roleLabel,
  menuTitle,
  menu = [],
  userName,
  title,
  subtitle,
  onBack,
  headerAction,
  onLogout,
  children,
}) {
  const navLinkClass =
    (base, active) =>
    ({ isActive }) =>
      [base, isActive && active].filter(Boolean).join(' ');

  return (
    <div className={styles.shell}>
      {/* ---------- Шапка для телефона ---------- */}
      <header className={styles.mobileHeader}>
        <span className={styles.stars} aria-hidden="true" />
        {onBack && (
          <button type="button" className={styles.back} onClick={onBack} aria-label="Назад">
            <ArrowLeft size={26} />
          </button>
        )}
        <p className={styles.mobileContext}>
          {CLINIC_NAME} · {roleLabel}
        </p>
        <h1 className={styles.mobileTitle}>{title}</h1>
        {subtitle && <p className={styles.mobileSubtitle}>{subtitle}</p>}
      </header>

      {/* ---------- Шапка для компьютера ---------- */}
      <header className={styles.desktopHeader}>
        <div className={styles.brand}>
          <span className={styles.brandMark} aria-hidden="true">
            +
          </span>
          <span className={styles.brandName}>{CLINIC_NAME}</span>
        </div>
        <div className={styles.account}>
          <span className={styles.roleBadge}>{roleLabel}</span>
          {userName && <span className={styles.userName}>{userName}</span>}
          {userName && (
            <span className={styles.avatar} aria-hidden="true">
              {initialsOf(userName)}
            </span>
          )}
          {onLogout && (
            <button type="button" className={styles.logout} onClick={onLogout}>
              <LogOut size={16} aria-hidden="true" />
              Выйти
            </button>
          )}
        </div>
      </header>

      <div className={styles.workspace}>
        <nav className={styles.sidebar} aria-label="Основное меню">
          {menuTitle && <p className={styles.sidebarTitle}>{menuTitle}</p>}
          {menu.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={navLinkClass(styles.sideItem, styles.sideItemActive)}
            >
              <Icon size={19} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>

        <main className={styles.content}>
          <div className={styles.pageHeading}>
            <div>
              {onBack && (
                <button type="button" className={styles.desktopBack} onClick={onBack}>
                  <ArrowLeft size={16} aria-hidden="true" /> Назад
                </button>
              )}
              <h1 className={styles.pageTitle}>{title}</h1>
              {subtitle && <p className={styles.pageSubtitle}>{subtitle}</p>}
            </div>
            {headerAction}
          </div>
          {children}
        </main>
      </div>

      {/* ---------- Нижнее меню для телефона ---------- */}
      <nav className={styles.bottomNav} aria-label="Основное меню">
        {menu.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={navLinkClass(styles.bottomItem, styles.bottomItemActive)}
          >
            <Icon size={24} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
