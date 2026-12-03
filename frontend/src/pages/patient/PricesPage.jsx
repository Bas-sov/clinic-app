import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Card from '@/components/Card';
import ErrorMessage from '@/components/ErrorMessage';
import Spinner from '@/components/Spinner';
import { listServices } from '@/pages/patient/api';
import PatientLayout from '@/pages/patient/Layout';
import styles from '@/pages/patient/PricesPage.module.css';
import { useGoBack } from '@/pages/patient/useGoBack';
import { formatPrice } from '@/utils/format';

const GROUPS = [
  { category: 'consultation', title: 'Консультации врачей' },
  { category: 'analysis', title: 'Лабораторные исследования' },
  { category: 'procedure', title: 'Процедуры' },
];

// Консультация ведёт к выбору врача этой специальности, остальное — сразу к дате и времени.
const bookingLink = (service) =>
  service.category === 'consultation'
    ? `/patient/book?specialty=${service.specialty_id}`
    : `/patient/services/time?service=${service.id}`;

/** Прайс-лист по категориям. Каждая строка — ссылка на запись. */
export default function PricesPage() {
  const goBack = useGoBack('/patient');
  const { data, loading, error, reload } = useApiData(() => listServices(), []);

  return (
    <PatientLayout
      title="Прайс-лист"
      subtitle="Нажмите на услугу, чтобы записаться"
      onBack={goBack}
    >
      {loading && <Spinner />}
      {error && <ErrorMessage onRetry={reload}>{error.message}</ErrorMessage>}

      {GROUPS.map(({ category, title }) => {
        const items = data?.filter((s) => s.category === category) ?? [];
        if (items.length === 0) return null;
        return (
          <Card key={category} className={styles.group}>
            <h2 className={styles.title}>{title}</h2>
            {items.map((service) => (
              <Link key={service.id} to={bookingLink(service)} className={styles.row}>
                <span className={styles.name}>
                  {service.name}
                  <span className={styles.muted}>{service.duration_minutes} мин</span>
                </span>
                <span className={styles.price}>{formatPrice(service.price)}</span>
                <ChevronRight size={16} className={styles.chevron} aria-hidden="true" />
              </Link>
            ))}
          </Card>
        );
      })}

      {data && <p className={styles.muted}>Оплата в клинике после визита.</p>}
    </PatientLayout>
  );
}
