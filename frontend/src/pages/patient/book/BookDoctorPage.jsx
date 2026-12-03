import { ArrowRight } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Button from '@/components/Button';
import Card from '@/components/Card';
import EmptyState from '@/components/EmptyState';
import ErrorMessage from '@/components/ErrorMessage';
import MonthCalendar from '@/components/MonthCalendar';
import Spinner from '@/components/Spinner';
import TextField from '@/components/TextField';
import { getDoctorSlots, listDoctors, listSpecialties } from '@/pages/patient/api';
import styles from '@/pages/patient/book/Book.module.css';
import BookingSteps from '@/pages/patient/book/BookingSteps';
import DoctorCard from '@/pages/patient/book/DoctorCard';
import PatientLayout from '@/pages/patient/Layout';
import { useGoBack } from '@/pages/patient/useGoBack';
import { formatDate, monthEnd, todayISO } from '@/utils/format';

const none = () => Promise.resolve(null);

/**
 * Шаг 1 записи: специальность → врач → день со свободным временем.
 * Весь выбор — в адресе (?specialty=&doctor=&month=&date=): «Назад» и обновление страницы его не теряют.
 */
export default function BookDoctorPage() {
  const navigate = useNavigate();
  const goBack = useGoBack('/patient');
  const [params, setParams] = useSearchParams();
  const specialtyId = params.get('specialty');
  const doctorId = params.get('doctor');
  const date = params.get('date');
  const thisMonth = todayISO().slice(0, 7);
  const month = params.get('month') ?? date?.slice(0, 7) ?? thisMonth;

  const specialties = useApiData(listSpecialties, []);
  const doctors = useApiData(specialtyId ? () => listDoctors(specialtyId) : none, [specialtyId]);
  const slots = useApiData(
    doctorId ? () => getDoctorSlots(doctorId, `${month}-01`, monthEnd(month)) : none,
    [doctorId, month],
  );
  const available = new Set(slots.data?.map((s) => s.work_date));
  const doctor = doctors.data?.find((d) => String(d.id) === doctorId);

  // Выбор меняет адрес без новой записи в истории; смена врача или специальности сбрасывает дату.
  function update(changes) {
    const next = Object.fromEntries(params);
    Object.entries(changes).forEach(([key, value]) => {
      if (value == null) delete next[key];
      else next[key] = value;
    });
    setParams(next, { replace: true });
  }

  const specialtyOptions = (specialties.data ?? []).map((s) => ({
    value: String(s.id),
    label: s.name,
  }));

  return (
    <PatientLayout title="Запись к врачу" subtitle="Выберите врача и дату" onBack={goBack}>
      <div className={styles.column}>
        <BookingSteps step={1} title="Врач и дата" />

        {specialties.error && (
          <ErrorMessage onRetry={specialties.reload}>{specialties.error.message}</ErrorMessage>
        )}
        <TextField
          as="select"
          label="Специальность"
          placeholder={specialties.loading ? 'Загружаем…' : 'Выберите специальность'}
          options={specialtyOptions}
          value={specialtyId ?? ''}
          onChange={(e) =>
            update({ specialty: e.target.value, doctor: null, date: null, month: null })
          }
        />

        {doctors.loading && <Spinner />}
        {doctors.error && (
          <ErrorMessage onRetry={doctors.reload}>{doctors.error.message}</ErrorMessage>
        )}
        {doctors.data?.length === 0 && <EmptyState title="Нет врачей для записи" />}
        {doctors.data?.map((d) => (
          <DoctorCard
            key={d.id}
            doctor={d}
            selected={String(d.id) === doctorId}
            onSelect={() => update({ doctor: String(d.id), date: null })}
          />
        ))}

        {doctor && (
          <Card>
            <MonthCalendar
              month={month}
              minMonth={thisMonth}
              onMonthChange={(value) => update({ month: value })}
              available={available}
              value={date}
              onChange={(value) => update({ date: value })}
              loading={slots.loading}
            />
            {slots.error && (
              <ErrorMessage onRetry={slots.reload}>{slots.error.message}</ErrorMessage>
            )}
            {slots.data?.length === 0 && (
              <p className={styles.muted}>
                В этом месяце свободного времени нет — посмотрите следующий.
              </p>
            )}
          </Card>
        )}

        <Button
          variant="main"
          block
          icon={ArrowRight}
          disabled={!doctor || !date}
          onClick={() => navigate(`/patient/book/time?doctor=${doctorId}&date=${date}`)}
        >
          Далее
        </Button>
        {doctor && date && (
          <p className={styles.summary}>
            Выбрано: {doctor.specialty.name.toLowerCase()} · {formatDate(date)}
          </p>
        )}
      </div>
    </PatientLayout>
  );
}
