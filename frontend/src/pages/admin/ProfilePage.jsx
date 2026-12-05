import { LogOut } from 'lucide-react';

import { useAuth } from '@/auth/auth-context';
import Button from '@/components/Button';
import Card from '@/components/Card';
import ChangePasswordForm from '@/components/ChangePasswordForm';
import { changePassword } from '@/pages/admin/api';
import AdminLayout from '@/pages/admin/Layout';
import styles from '@/pages/admin/ProfilePage.module.css';
import { fullName } from '@/utils/format';

/** Профиль администратора. Здесь же кнопка «Выйти» — на телефоне другой нет. */
export default function ProfilePage() {
  const { user, logout } = useAuth();

  return (
    <AdminLayout title="Профиль" subtitle={fullName(user)}>
      <Card>
        <p className={styles.label}>Email для входа</p>
        <p>{user.email}</p>
        <Card.Divider />
        <p className={styles.label}>Телефон</p>
        <p>{user.phone}</p>
      </Card>
      <ChangePasswordForm onSubmit={changePassword} />
      <Button variant="outline" icon={LogOut} block onClick={logout}>
        Выйти
      </Button>
    </AdminLayout>
  );
}
