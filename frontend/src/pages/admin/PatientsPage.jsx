import { Search, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Button from '@/components/Button';
import Card from '@/components/Card';
import EmptyState from '@/components/EmptyState';
import ErrorMessage from '@/components/ErrorMessage';
import Spinner from '@/components/Spinner';
import TextField from '@/components/TextField';
import { listPatients } from '@/pages/admin/api';
import styles from '@/pages/admin/Directory.module.css';
import AdminLayout from '@/pages/admin/Layout';
import { formatDate, formatPhone, fullName } from '@/utils/format';

const LIMIT = 30;

/** Пациенты: поиск (?q=) по ФИО, телефону или email и переход в карточку с медкартой. */
export default function PatientsPage() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const [input, setInput] = useState(query);
  // Адрес сменился без формы (кнопка «Назад» в браузере) — поле показывает тот же запрос, что и список.
  const [shownQuery, setShownQuery] = useState(query);
  if (query !== shownQuery) {
    setShownQuery(query);
    setInput(query);
  }
  const { data, loading, error, reload } = useApiData(
    () => listPatients({ search: query || undefined, limit: LIMIT }),
    [query],
  );

  return (
    <AdminLayout title="Пациенты" subtitle={data && `Найдено: ${data.total}`}>
      <div className={styles.column}>
        <div className={styles.toolbar}>
          <form
            className={styles.search}
            onSubmit={(e) => {
              e.preventDefault();
              setParams(input.trim() ? { q: input.trim() } : {}, { replace: true });
            }}
          >
            <TextField
              label="Поиск"
              placeholder="ФИО, телефон или email"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className={styles.grow}
            />
            <Button type="submit" icon={Search}>
              Найти
            </Button>
          </form>
          <Button as={Link} to="/admin/patients/new" variant="main" icon={UserPlus}>
            Добавить
          </Button>
        </div>

        {loading && <Spinner />}
        {error && <ErrorMessage onRetry={reload}>{error.message}</ErrorMessage>}
        {data?.items.length === 0 && <EmptyState title="Никого не нашли" />}

        {data?.items.map((p) => (
          <Card key={p.id} as={Link} to={`/admin/patients/${p.id}`} className={styles.item}>
            <div>
              <p className={styles.name}>{fullName(p)}</p>
              <p className={styles.muted}>
                {[
                  `№ ${p.medical_card_number}`,
                  p.birth_date && formatDate(p.birth_date),
                  p.phone && formatPhone(p.phone),
                  p.email,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
          </Card>
        ))}
        {data && data.total > data.items.length && (
          <p className={styles.muted}>Показаны первые {LIMIT} — уточните поиск.</p>
        )}
      </div>
    </AdminLayout>
  );
}
