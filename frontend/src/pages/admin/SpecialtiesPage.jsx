import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Badge from '@/components/Badge';
import Button from '@/components/Button';
import Card from '@/components/Card';
import ConfirmDialog from '@/components/ConfirmDialog';
import ErrorMessage from '@/components/ErrorMessage';
import Spinner from '@/components/Spinner';
import TextField from '@/components/TextField';
import { useToast } from '@/components/toast-context';
import {
  createSpecialty,
  deleteSpecialty,
  listServices,
  listSpecialties,
  renameSpecialty,
} from '@/pages/admin/api';
import styles from '@/pages/admin/Directory.module.css';
import AdminLayout from '@/pages/admin/Layout';
import { formatPrice } from '@/utils/format';

/** Поле с кнопкой: добавление новой специальности и переименование существующей. */
function NameForm({ initial = '', label, submitLabel, icon, onSubmit, onCancel }) {
  const [name, setName] = useState(initial);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!name.trim()) {
      setError('Укажите название');
      return;
    }
    setSaving(true);
    try {
      await onSubmit(name.trim());
      setName('');
    } catch (e) {
      setError(e.fieldError?.('name') ?? e.message);
    }
    setSaving(false);
  }

  return (
    <form className={styles.inlineForm} onSubmit={submit} noValidate>
      <TextField
        label={label}
        maxLength={100}
        value={name}
        error={error}
        autoFocus={Boolean(onCancel)}
        onChange={(e) => {
          setName(e.target.value);
          setError(null);
        }}
        className={styles.grow}
      />
      <Button type="submit" icon={icon} loading={saving}>
        {submitLabel}
      </Button>
      {onCancel && (
        <Button variant="outline" disabled={saving} onClick={onCancel}>
          Отмена
        </Button>
      )}
    </form>
  );
}

function SpecialtyRow({ specialty, consultation, onRename, onDelete }) {
  const [renaming, setRenaming] = useState(false);

  if (renaming) {
    return (
      <Card>
        <NameForm
          initial={specialty.name}
          label="Новое название"
          submitLabel="Сохранить"
          onSubmit={async (name) => {
            await onRename(name);
            setRenaming(false);
          }}
          onCancel={() => setRenaming(false)}
        />
        {consultation && (
          <p className={styles.muted}>
            Название приёма («{consultation.name}») не изменится — его меняют в карточке услуги.
          </p>
        )}
      </Card>
    );
  }

  return (
    <Card className={styles.service}>
      <div className={styles.serviceInfo}>
        <p className={styles.name}>{specialty.name}</p>
        {consultation ? (
          <p className={styles.muted}>
            <Link to={`/admin/services/${consultation.id}`}>{consultation.name}</Link> ·{' '}
            {formatPrice(consultation.price)}
            {!consultation.is_visible && ' · скрыт — записи к этим врачам нет'}
          </p>
        ) : (
          <p className={styles.muted}>Нет приёма — к врачам этой специальности нельзя записаться</p>
        )}
      </div>
      {!consultation && <Badge tone="danger">Нет приёма</Badge>}
      <div className={styles.priceForm}>
        {!consultation && (
          <Button as={Link} to={`/admin/services/new?specialty=${specialty.id}`} icon={Plus}>
            Добавить приём
          </Button>
        )}
        <Button variant="outline" icon={Pencil} onClick={() => setRenaming(true)}>
          Переименовать
        </Button>
        {/* Специальность с приёмом удалить нельзя: сервер не даёт удалять услуги. */}
        {!consultation && (
          <Button variant="danger" icon={Trash2} onClick={onDelete}>
            Удалить
          </Button>
        )}
      </div>
    </Card>
  );
}

/**
 * Специальности. Чтобы к врачам специальности можно было записаться, у неё должен быть приём —
 * услуга вида «Приём врача». Новое направление: специальность → приём → врач → слоты.
 */
export default function SpecialtiesPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const specialties = useApiData(listSpecialties, []);
  const services = useApiData(() => listServices('consultation'), []);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const consultationOf = new Map(services.data?.map((s) => [s.specialty_id, s]));
  const reload = () => {
    specialties.reload();
    services.reload();
  };

  async function add(name) {
    const created = await createSpecialty(name);
    toast(`Специальность «${created.name}» добавлена. Теперь добавьте для неё приём`);
    reload();
  }

  async function remove() {
    setBusy(true);
    try {
      await deleteSpecialty(deleting.id);
      toast('Специальность удалена');
    } catch (e) {
      toast(e.message, 'error');
    }
    setBusy(false);
    setDeleting(null);
    reload();
  }

  const back = () => (location.key === 'default' ? navigate('/admin/services') : navigate(-1));
  const error = specialties.error ?? services.error;
  const loading = specialties.loading || services.loading;

  return (
    <AdminLayout title="Специальности" onBack={back}>
      <div className={styles.column}>
        <Card>
          <NameForm label="Новая специальность" submitLabel="Добавить" icon={Plus} onSubmit={add} />
          <p className={styles.muted}>
            Новое направление: специальность → приём (услуга) → врач → слоты в расписании.
          </p>
        </Card>

        {loading && !specialties.data && <Spinner />}
        {error && <ErrorMessage onRetry={reload}>{error.message}</ErrorMessage>}
        {specialties.data &&
          services.data &&
          specialties.data.map((s) => (
            <SpecialtyRow
              key={s.id}
              specialty={s}
              consultation={consultationOf.get(s.id)}
              onRename={async (name) => {
                await renameSpecialty(s.id, name);
                toast('Специальность переименована');
                reload();
              }}
              onDelete={() => setDeleting(s)}
            />
          ))}
      </div>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Удалить специальность «${deleting?.name ?? ''}»?`}
        text="Это действие нельзя отменить. Если к специальности привязаны врачи, сервер откажет."
        confirmLabel="Удалить"
        cancelLabel="Не удалять"
        danger
        loading={busy}
        onConfirm={remove}
        onCancel={() => setDeleting(null)}
      />
    </AdminLayout>
  );
}
