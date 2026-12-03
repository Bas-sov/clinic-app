import {
  CalendarClock,
  ClipboardList,
  ReceiptText,
  Stethoscope,
  UserRound,
  Users,
} from 'lucide-react';

import { useAuth } from '@/auth/auth-context';
import AppShell from '@/components/AppShell';
import { fullName } from '@/utils/format';

const MENU = [
  { to: '/admin', label: 'Записи', icon: ClipboardList, end: true },
  { to: '/admin/schedule', label: 'Расписание', icon: CalendarClock },
  { to: '/admin/doctors', label: 'Врачи', icon: Stethoscope },
  { to: '/admin/patients', label: 'Пациенты', icon: Users },
  { to: '/admin/services', label: 'Прайс', icon: ReceiptText },
  { to: '/admin/profile', label: 'Профиль', icon: UserRound },
];

/** Каркас всех страниц администратора. Каждая страница оборачивает содержимое в <AdminLayout title=…>. */
export default function AdminLayout({ title, subtitle, onBack, headerAction, children }) {
  const { user, logout } = useAuth();
  return (
    <AppShell
      roleLabel="Администратор"
      menuTitle="Управление клиникой"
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
