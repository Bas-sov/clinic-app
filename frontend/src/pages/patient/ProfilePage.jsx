import { LogOut } from 'lucide-react';

import { useAuth } from '@/auth/auth-context';
import Button from '@/components/Button';
import Card from '@/components/Card';
import PatientLayout from '@/pages/patient/Layout';
import styles from '@/pages/patient/ProfilePage.module.css';
import { formatDate, formatPhone, fullName } from '@/utils/format';

/** Профиль пациента. Здесь же кнопка «Выйти» — на телефоне другой нет. */
export default function ProfilePage() {
  const { user, logout } = useAuth();

  return (
    <PatientLayout title="Профиль" subtitle={fullName(user)}>
      <Card>
        <p className={styles.label}>Дата рождения</p>
        <p>{user.birth_date ? formatDate(user.birth_date) : '—'}</p>
        <Card.Divider />
        <p className={styles.label}>Телефон</p>
        <p>{user.phone ? formatPhone(user.phone) : '—'}</p>
        <Card.Divider />
        <p className={styles.label}>Email</p>
        <p>{user.email ?? '—'}</p>
      </Card>
      <Button variant="outline" icon={LogOut} block onClick={logout}>
        Выйти
      </Button>
    </PatientLayout>
  );
}
