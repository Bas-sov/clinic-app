import { CalendarDays, ClipboardList, House, UserRound } from 'lucide-react';

import { useAuth } from '@/auth/auth-context';
import AppShell from '@/components/AppShell';
import { fullName } from '@/utils/format';

const MENU = [
  { to: '/doctor', label: 'Главная', icon: House, end: true },
  { to: '/doctor/today', label: 'Сегодня', icon: ClipboardList },
  { to: '/doctor/month', label: 'Месяц', icon: CalendarDays },
  { to: '/doctor/profile', label: 'Профиль', icon: UserRound },
];

/** Каркас всех страниц врача. Каждая страница оборачивает своё содержимое в <DoctorLayout title=…>. */
export default function DoctorLayout({ title, subtitle, onBack, headerAction, children }) {
  const { user, logout } = useAuth();
  return (
    <AppShell
      roleLabel="Врач"
      menuTitle="Кабинет врача"
      menu={MENU}
      userName={fullName(user)}
      title={title}
      subtitle={subtitle}
      onBack={onBack}
      headerAction={headerAction}
      onLogout={logout}
    >
      {children}
    </AppShell>
  );
}
