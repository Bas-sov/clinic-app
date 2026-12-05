import { CalendarPlus } from 'lucide-react';
import { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Button from '@/components/Button';
import Card from '@/components/Card';
import ErrorMessage from '@/components/ErrorMessage';
import TextField from '@/components/TextField';
import { useToast } from '@/components/toast-context';
import { createSlotsBatch, listDoctors } from '@/pages/admin/api';
import AdminLayout from '@/pages/admin/Layout';
import { NO_DOCTOR, ownerOptions, PROCEDURE_CABINET } from '@/pages/admin/schedule';
import styles from '@/pages/admin/SchedulePage.module.css';
import { plural, todayISO } from '@/utils/format';

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const MAX_DAYS = 92;

function addDays(iso, days) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const daysBetween = (from, to) =>
  (new Date(`${to}T00:00:00Z`) - new Date(`${from}T00:00:00Z`)) / 86_400_000;

function validate(f) {
  const errors = {};
  if (!f.owner) errors.owner = 'Выберите врача или кабинет';
  if (!f.cabinet.trim()) errors.cabinet = 'Укажите кабинет';
  if (!f.dateFrom) errors.dateFrom = 'Укажите дату';
  else if (f.dateFrom < todayISO()) errors.dateFrom = 'Дата уже прошла';
  if (!f.dateTo) errors.dateTo = 'Укажите дату';
  else if (f.dateFrom && f.dateTo < f.dateFrom) errors.dateTo = 'Раньше даты начала';
  else if (f.dateFrom && daysBetween(f.dateFrom, f.dateTo) > MAX_DAYS)
    errors.dateTo = 'Период не длиннее 3 месяцев';
  if (f.weekdays.length === 0) errors.weekdays = 'Выберите хотя бы один день';
  if (!f.start) errors.start = 'Укажите время';
  if (!f.end) errors.end = 'Укажите время';
  else if (f.start && f.end <= f.start) errors.end = 'Позже времени начала';
  const minutes = Number(f.minutes);
  if (!Number.isInteger(minutes) || minutes < 5 || minutes > 240)
    errors.minutes = 'От 5 до 240 минут';
  return errors;
}

// Поля ответа 422 → поля формы.
const SERVER_FIELDS = {
  doctor_id: 'owner',
  cabinet: 'cabinet',
  date_from: 'dateFrom',
  date_to: 'dateTo',
  weekdays: 'weekdays',
  start_time: 'start',
  end_time: 'end',
  slot_minutes: 'minutes',
};

/**
 * Создание слотов на период по дням недели. Пересечения с существующими слотами и прошедшее время
 * сервер пропускает сам — повторный запуск за тот же период дублей не создаст.
 */
export default function ScheduleCreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [params] = useSearchParams();
  const doctors = useApiData(() => listDoctors({ limit: 100 }), []);

  const today = todayISO();
  const [form, setForm] = useState(() => {
    const owner = params.get('doctor') ?? '';
    const noDoctor = owner === NO_DOCTOR;
    return {
      owner,
      // Кабинет врача подставится, когда загрузится список врачей.
      cabinet: noDoctor ? (params.get('cabinet') ?? PROCEDURE_CABINET) : '',
      dateFrom: today,
      dateTo: addDays(today, 27),
      weekdays: [1, 2, 3, 4, 5],
      start: '09:00',
      end: '18:00',
      minutes: noDoctor ? '15' : '30',
    };
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const doctorById = (id) => doctors.data?.items.find((d) => String(d.id) === id);
  // Пока врачи грузятся, кабинет из профиля ещё неизвестен — показываем его, как только он есть.
  const [cabinetTouched, setCabinetTouched] = useState(false);
  const cabinet =
    !cabinetTouched && form.owner && form.owner !== NO_DOCTOR && !form.cabinet
      ? (doctorById(form.owner)?.cabinet ?? '')
      : form.cabinet;
  const current = { ...form, cabinet };

  function set(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: null, common: null }));
  }

  function chooseOwner(value) {
    const noDoctor = value === NO_DOCTOR;
    setCabinetTouched(false);
    setForm((prev) => ({
      ...prev,
      owner: value,
      cabinet: noDoctor ? PROCEDURE_CABINET : (doctorById(value)?.cabinet ?? ''),
      minutes: noDoctor ? '15' : '30',
    }));
    setErrors((prev) => ({ ...prev, owner: null, cabinet: null, common: null }));
  }

  function toggleDay(day) {
    set(
      'weekdays',
      current.weekdays.includes(day)
        ? current.weekdays.filter((d) => d !== day)
        : [...current.weekdays, day].sort(),
    );
  }

  async function submit(event) {
    event.preventDefault();
    const found = validate(current);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    const noDoctor = current.owner === NO_DOCTOR;
    setSaving(true);
    try {
      const result = await createSlotsBatch({
        doctor_id: noDoctor ? null : Number(current.owner),
        cabinet: current.cabinet.trim(),
        date_from: current.dateFrom,
        date_to: current.dateTo,
        weekdays: current.weekdays,
        start_time: current.start,
        end_time: current.end,
        slot_minutes: Number(current.minutes),
      });
      toast(
        `Создано ${result.created} ${plural(result.created, ['слот', 'слота', 'слотов'])}` +
          (result.skipped ? `, пропущено ${result.skipped} (заняты или в прошлом)` : ''),
      );
      const query = new URLSearchParams(
        noDoctor
          ? { doctor: NO_DOCTOR, cabinet: current.cabinet.trim(), date: current.dateFrom }
          : { doctor: current.owner, date: current.dateFrom },
      );
      navigate(`/admin/schedule?${query}`, { replace: true });
    } catch (e) {
      const fieldErrors = {};
      for (const { field, message } of e.fields ?? []) {
        if (SERVER_FIELDS[field]) fieldErrors[SERVER_FIELDS[field]] = message;
      }
      // Проверки целиком (период, время) сервер отдаёт без поля — показываем текстом над кнопкой.
      const common = e.fields?.find((f) => !SERVER_FIELDS[f.field])?.message ?? e.message;
      setErrors(Object.keys(fieldErrors).length ? fieldErrors : { common });
      setSaving(false);
    }
  }

  const goBack = () => (location.key === 'default' ? navigate('/admin/schedule') : navigate(-1));

  return (
    <AdminLayout title="Создать слоты" onBack={goBack}>
      {doctors.error && (
        <ErrorMessage onRetry={doctors.reload}>{doctors.error.message}</ErrorMessage>
      )}
      <Card>
        <form className={styles.form} onSubmit={submit} noValidate>
          <TextField
            as="select"
            label="Чьё расписание"
            placeholder={doctors.loading ? 'Загрузка…' : 'Выберите врача или кабинет'}
            options={ownerOptions(doctors.data?.items)}
            value={current.owner}
            error={errors.owner}
            onChange={(e) => chooseOwner(e.target.value)}
          />
          <TextField
            label="Кабинет"
            hint={
              current.owner && current.owner !== NO_DOCTOR
                ? 'Из профиля врача, можно изменить'
                : null
            }
            maxLength={20}
            value={current.cabinet}
            error={errors.cabinet}
            onChange={(e) => {
              setCabinetTouched(true);
              set('cabinet', e.target.value);
            }}
          />
          <div className={styles.pair}>
            <TextField
              label="С"
              type="date"
              min={today}
              value={current.dateFrom}
              error={errors.dateFrom}
              onChange={(e) => set('dateFrom', e.target.value)}
            />
            <TextField
              label="По"
              type="date"
              min={current.dateFrom || today}
              value={current.dateTo}
              error={errors.dateTo}
              onChange={(e) => set('dateTo', e.target.value)}
            />
          </div>

          <div>
            <p className={styles.label}>Дни недели</p>
            <div className={styles.weekdays}>
              {WEEKDAYS.map((name, i) => (
                <button
                  key={name}
                  type="button"
                  className={styles.weekday}
                  aria-pressed={current.weekdays.includes(i + 1)}
                  onClick={() => toggleDay(i + 1)}
                >
                  {name}
                </button>
              ))}
            </div>
            {errors.weekdays && <p className={styles.error}>{errors.weekdays}</p>}
          </div>

          <div className={styles.pair}>
            <TextField
              label="Начало дня"
              type="time"
              value={current.start}
              error={errors.start}
              onChange={(e) => set('start', e.target.value)}
            />
            <TextField
              label="Конец дня"
              type="time"
              value={current.end}
              error={errors.end}
              onChange={(e) => set('end', e.target.value)}
            />
          </div>
          <TextField
            label="Длительность слота, минут"
            type="number"
            inputMode="numeric"
            min={5}
            max={240}
            value={current.minutes}
            error={errors.minutes}
            hint="Неполный слот в конце дня не создаётся"
            onChange={(e) => set('minutes', e.target.value)}
          />

          {errors.common && <p className={styles.formError}>{errors.common}</p>}
          <Button type="submit" variant="main" block icon={CalendarPlus} loading={saving}>
            Создать слоты
          </Button>
        </form>
      </Card>
    </AdminLayout>
  );
}
