import { CalendarPlus, FlaskConical, ReceiptText } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import { useAuth } from '@/auth/auth-context';
import { listAppointments } from '@/pages/patient/api';
import AppointmentCard from '@/pages/patient/components/AppointmentCard';
import NavTile from '@/pages/patient/components/NavTile';
import styles from '@/pages/patient/HomePage.module.css';
import PatientLayout from '@/pages/patient/Layout';

/**
 * Главная пациента: ближайшая запись (если есть) и плитки из макета.
 * «Техподдержку» не показываем: на бэкенде её нет.
 */
export default function HomePage() {
  const { user } = useAuth();
  const { data } = useApiData(() => listAppointments('upcoming', { limit: 1 }), []);
  const next = data?.items[0];

  return (
    <PatientLayout
      title={`Здравствуйте, ${user.first_name}!`}
      subtitle="Добро пожаловать в нашу клинику"
    >
      {next && (
        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>Ближайшая запись</h2>
            <Link to="/patient/medcard/appointments" className={styles.all}>
              Все записи
            </Link>
          </div>
          <AppointmentCard
            appointment={next}
            compact
            to={`/patient/medcard/appointments/${next.id}`}
          />
        </section>
      )}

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
