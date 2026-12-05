import { GraduationCap, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Badge from '@/components/Badge';
import Button from '@/components/Button';
import Card from '@/components/Card';
import ErrorMessage from '@/components/ErrorMessage';
import Spinner from '@/components/Spinner';
import TextField from '@/components/TextField';
import { useToast } from '@/components/toast-context';
import { listServices, updateService } from '@/pages/admin/api';
import styles from '@/pages/admin/Directory.module.css';
import AdminLayout from '@/pages/admin/Layout';
import { formatPrice, SERVICE_CATEGORY } from '@/utils/format';

const CATEGORIES = ['consultation', 'analysis', 'procedure'];
const GROUP_TITLE = {
  consultation: 'Приёмы врачей',
  analysis: 'Анализы',
  procedure: 'Процедуры',
};

function ServiceRow({ service, onChanged }) {
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [price, setPrice] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function save(data, success) {
    setBusy(true);
    try {
      await updateService(service.id, data);
      toast(success);
      setEditing(false);
      onChanged();
    } catch (e) {
      if (data.price !== undefined) setError(e.fieldError?.('price') ?? e.message);
      else toast(e.message, 'error');
    }
    setBusy(false);
  }

  function savePrice(event) {
    event.preventDefault();
    const value = price.trim().replace(',', '.');
    if (!/^\d+(\.\d{1,2})?$/.test(value) || Number(value) <= 0) {
      setError('Цена больше нуля, до копеек');
      return;
    }
    save({ price: value }, 'Цена изменена');
  }

  return (
    <Card className={styles.service}>
      <div className={styles.serviceInfo}>
        <Link to={`/admin/services/${service.id}`} className={styles.name}>
          {service.name}
        </Link>
        <p className={styles.muted}>
          {SERVICE_CATEGORY[service.category]} · {service.duration_minutes} мин
        </p>
      </div>

      {editing ? (
        <form className={styles.priceForm} onSubmit={savePrice} noValidate>
          <TextField
            label="Цена, ₽"
            inputMode="decimal"
            value={price}
            error={error}
            autoFocus
            onChange={(e) => {
              setPrice(e.target.value);
              setError(null);
            }}
            className={styles.priceInput}
          />
          <Button type="submit" loading={busy}>
            Сохранить
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => setEditing(false)}>
            Отмена
          </Button>
        </form>
      ) : (
        <>
          <span className={styles.price}>{formatPrice(service.price)}</span>
          <Button
            variant="outline"
            icon={Pencil}
            onClick={() => {
              setPrice(String(Number(service.price)));
              setError(null);
              setEditing(true);
            }}
          >
            Цена
          </Button>
        </>
      )}

      <label className={styles.toggle}>
        <input
          type="checkbox"
          checked={service.is_visible}
          disabled={busy}
          onChange={(e) =>
            save(
              { is_visible: e.target.checked },
              e.target.checked ? 'Услуга видна пациентам' : 'Услуга скрыта от пациентов',
            )
          }
        />
        Видна пациентам
      </label>
      {!service.is_visible && <Badge tone="neutral">Скрыта</Badge>}
    </Card>
  );
}

/**
 * Прайс: цена и видимость услуг, переходы к добавлению и изменению услуг и к специальностям. Новая цена действует для новых записей — в старых она сохранена.
 * Скрытая услуга пропадает из записи и прайса у пациента.
 */
export default function ServicesPage() {
  const { data, loading, error, reload } = useApiData(() => listServices(), []);

  return (
    <AdminLayout title="Прайс-лист" subtitle={data && `Услуг: ${data.length}`}>
      <div className={styles.column}>
        <div className={styles.toolbar}>
          <p className={styles.muted}>Нажмите на название, чтобы изменить услугу целиком.</p>
          <div className={styles.priceForm}>
            <Button as={Link} to="/admin/specialties" variant="outline" icon={GraduationCap}>
              Специальности
            </Button>
            <Button as={Link} to="/admin/services/new" variant="main" icon={Plus}>
              Добавить услугу
            </Button>
          </div>
        </div>
        {loading && <Spinner />}
        {error && <ErrorMessage onRetry={reload}>{error.message}</ErrorMessage>}
        {data &&
          CATEGORIES.map((category) => {
            const items = data.filter((s) => s.category === category);
            if (items.length === 0) return null;
            return (
              <section key={category} className={styles.column}>
                <h2 className={styles.group}>{GROUP_TITLE[category]}</h2>
                {category === 'consultation' && (
                  <p className={styles.muted}>
                    Если скрыть приём, к врачам этой специальности нельзя будет записаться.
                  </p>
                )}
                {items.map((s) => (
                  <ServiceRow key={s.id} service={s} onChanged={reload} />
                ))}
              </section>
            );
          })}
      </div>
    </AdminLayout>
  );
}
