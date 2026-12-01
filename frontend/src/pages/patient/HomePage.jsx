import { CalendarClock } from 'lucide-react';

import { useAuth } from '@/auth/auth-context';
import EmptyState from '@/components/EmptyState';
import PatientLayout from '@/pages/patient/Layout';

/** Главная пациента. Пока заглушка: записи, документы и запись на приём — следующими шагами. */
export default function HomePage() {
  const { user } = useAuth();

  return (
    <PatientLayout title={`Здравствуйте, ${user.first_name}!`} subtitle="Личный кабинет пациента">
      <EmptyState icon={CalendarClock} title="Скоро здесь будут ваши записи">
        Раздел в разработке
      </EmptyState>
    </PatientLayout>
  );
}
