import { FolderHeart, House, UserRound } from 'lucide-react';

import { useAuth } from '@/auth/auth-context';
import AppShell from '@/components/AppShell';
import { fullName } from '@/utils/format';

const MENU = [
  { to: '/patient', label: 'Главная', icon: House, end: true },
  { to: '/patient/medcard', label: 'Медкарта', icon: FolderHeart },
  { to: '/patient/profile', label: 'Профиль', icon: UserRound },
];

/** Каркас всех страниц пациента. Каждая страница оборачивает своё содержимое в <PatientLayout>. */
export default function PatientLayout({ title, subtitle, onBack, headerAction, children }) {
  const { user, logout } = useAuth();
  return (
    <AppShell
      roleLabel="Пациент"
      menuTitle="Личный кабинет"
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
