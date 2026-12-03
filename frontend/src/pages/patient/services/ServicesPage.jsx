import { ArrowRight, Search } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Button from '@/components/Button';
import EmptyState from '@/components/EmptyState';
import ErrorMessage from '@/components/ErrorMessage';
import Notice from '@/components/Notice';
import Spinner from '@/components/Spinner';
import TextField from '@/components/TextField';
import { listServices } from '@/pages/patient/api';
import styles from '@/pages/patient/book/Book.module.css';
import BookingSteps from '@/pages/patient/book/BookingSteps';
import PatientLayout from '@/pages/patient/Layout';
import ServiceCard from '@/pages/patient/services/ServiceCard';
import { useGoBack } from '@/pages/patient/useGoBack';

// Консультации сюда не попадают: на них записываются через выбор врача.
const GROUPS = [
  { category: 'analysis', title: 'Лабораторные исследования' },
  { category: 'procedure', title: 'Процедуры' },
];

/** Шаг 1 записи на услугу без врача: поиск и выбор анализа или процедуры (?service=). */
export default function ServicesPage() {
  const navigate = useNavigate();
  const goBack = useGoBack('/patient');
  const [params, setParams] = useSearchParams();
  const serviceId = params.get('service');
  const [query, setQuery] = useState('');
  const { data, loading, error, reload } = useApiData(() => listServices(), []);

  // Список небольшой и уже загружен целиком — ищем прямо в браузере.
  const needle = query.trim().toLowerCase();
  const found = (data ?? []).filter((s) => !needle || s.name.toLowerCase().includes(needle));
  const selected = data?.find((s) => String(s.id) === serviceId);

  return (
    <PatientLayout
      title="Выберите услугу"
      subtitle="Анализы и процедуры без визита к врачу"
      onBack={goBack}
    >
      <div className={styles.column}>
        <BookingSteps step={1} title="Услуга" />
        <p className={styles.muted}>
          Запишитесь сразу на исследование — предварительный приём врача не нужен.
        </p>
        <TextField
          type="search"
          aria-label="Поиск услуги"
          placeholder="Название анализа или процедуры"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        {loading && <Spinner />}
        {error && <ErrorMessage onRetry={reload}>{error.message}</ErrorMessage>}
        {data && found.every((s) => s.category === 'consultation') && (
          <EmptyState icon={Search} title="Ничего не нашлось" />
        )}

        {GROUPS.map(({ category, title }) => {
          const items = found.filter((s) => s.category === category);
          if (items.length === 0) return null;
          return (
            <section key={category} className={styles.column}>
              <h2 className={styles.heading}>{title}</h2>
              {items.map((service) => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  selected={String(service.id) === serviceId}
                  onSelect={() => setParams({ service: String(service.id) }, { replace: true })}
                />
              ))}
            </section>
          );
        })}

        {selected?.preparation && <Notice title="Как подготовиться">{selected.preparation}</Notice>}
        <Button
          variant="main"
          block
          icon={ArrowRight}
          disabled={!selected}
          onClick={() => navigate(`/patient/services/time?service=${serviceId}`)}
        >
          Далее
        </Button>
      </div>
    </PatientLayout>
  );
}
