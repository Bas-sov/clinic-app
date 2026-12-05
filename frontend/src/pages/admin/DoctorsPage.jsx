import { UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Button from '@/components/Button';
import Card from '@/components/Card';
import EmptyState from '@/components/EmptyState';
import ErrorMessage from '@/components/ErrorMessage';
import Spinner from '@/components/Spinner';
import { listDoctors } from '@/pages/admin/api';
import styles from '@/pages/admin/Directory.module.css';
import AdminLayout from '@/pages/admin/Layout';
import { formatPhone, fullName } from '@/utils/format';

/** Врачи клиники. Чтобы к новому врачу можно было записаться, ему создают слоты в «Расписании». */
export default function DoctorsPage() {
  const { data, loading, error, reload } = useApiData(() => listDoctors({ limit: 100 }), []);

  return (
    <AdminLayout title="Врачи" subtitle={data && `Всего: ${data.total}`}>
      <div className={styles.column}>
        <div className={styles.toolbar}>
          <p className={styles.muted}>Нажмите на врача, чтобы изменить данные или пароль.</p>
          <Button as={Link} to="/admin/doctors/new" variant="main" icon={UserPlus}>
            Добавить врача
          </Button>
        </div>

        {loading && <Spinner />}
        {error && <ErrorMessage onRetry={reload}>{error.message}</ErrorMessage>}
        {data?.items.length === 0 && <EmptyState title="Врачей пока нет" />}

        {data?.items.map((d) => (
          <Card key={d.id} as={Link} to={`/admin/doctors/${d.id}`} className={styles.item}>
            <div>
              <p className={styles.name}>{fullName(d)}</p>
              <p className={styles.muted}>
                {[
                  d.specialty.name,
                  d.cabinet && `каб. ${d.cabinet}`,
                  d.experience_years != null && `стаж ${d.experience_years} л.`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <p className={styles.muted}>
                {formatPhone(d.phone)} · {d.email}
              </p>
            </div>
          </Card>
        ))}
      </div>
    </AdminLayout>
  );
}
