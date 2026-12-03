import { CalendarPlus, FlaskConical, ReceiptText } from 'lucide-react';

import { useAuth } from '@/auth/auth-context';
import NavTile from '@/pages/patient/components/NavTile';
import PatientLayout from '@/pages/patient/Layout';

/**
 * Главная пациента — плитки из макета. «Техподдержку» не показываем: на бэкенде её нет.
 * Карточка ближайшей записи появится вместе с «Моими записями».
 */
export default function HomePage() {
  const { user } = useAuth();

  return (
    <PatientLayout
      title={`Здравствуйте, ${user.first_name}!`}
      subtitle="Добро пожаловать в нашу клинику"
    >
      <NavTile
        to="/patient/book"
        icon={CalendarPlus}
        title="Записаться на приём"
        text="Выберите врача, дату и время"
      />
      <NavTile
        to="/patient/services"
        icon={FlaskConical}
        title="Услуги без первичного приёма"
        text="Анализы и процедуры без визита к врачу"
      />
      <NavTile
        to="/patient/prices"
        icon={ReceiptText}
        title="Прайс-лист"
        text="Наши услуги и цены"
      />
    </PatientLayout>
  );
}
