import { CalendarDays, ClipboardList } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import { useAuth } from '@/auth/auth-context';
import Card from '@/components/Card';
import { getDayQueue } from '@/pages/doctor/api';
import styles from '@/pages/doctor/HomePage.module.css';
import DoctorLayout from '@/pages/doctor/Layout';
import { todayISO } from '@/utils/format';

/** Главная врача: сколько пациентов сегодня и сколько ещё ждут приёма. */
export default function HomePage() {
  const { user } = useAuth();
  const today = todayISO();
  const { data } = useApiData(() => getDayQueue(today), [today]);
  const waiting = data?.filter((a) => a.status === 'planned').length;

  return (
    <DoctorLayout title={`Добро пожаловать, ${user.first_name}`} subtitle={user.specialty}>
      <div className={styles.stats}>
        <Card>
          <p className={styles.label}>Записей сегодня</p>
          <p className={styles.value}>{data ? data.length : '—'}</p>
        </Card>
        <Card>
          <p className={styles.label}>Ожидают приёма</p>
          <p className={styles.value}>{data ? waiting : '—'}</p>
        </Card>
      </div>
      <Card as={Link} to="/doctor/today" className={styles.link}>
        <ClipboardList size={22} aria-hidden="true" />
        <div>
          <p className={styles.linkTitle}>Сегодняшние записи</p>
          <p className={styles.label}>Список и время пациентов</p>
        </div>
      </Card>
      <Card as={Link} to="/doctor/month" className={styles.link}>
        <CalendarDays size={22} aria-hidden="true" />
        <div>
          <p className={styles.linkTitle}>Встречи на месяц</p>
          <p className={styles.label}>Календарь и рабочая нагрузка</p>
        </div>
      </Card>
    </DoctorLayout>
  );
}
