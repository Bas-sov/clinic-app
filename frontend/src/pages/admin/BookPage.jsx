import { CalendarCheck, ChevronRight, Search } from 'lucide-react';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Button from '@/components/Button';
import Card from '@/components/Card';
import ConfirmDialog from '@/components/ConfirmDialog';
import EmptyState from '@/components/EmptyState';
import ErrorMessage from '@/components/ErrorMessage';
import SlotPicker from '@/components/SlotPicker';
import Spinner from '@/components/Spinner';
import Tabs from '@/components/Tabs';
import TextField from '@/components/TextField';
import { useToast } from '@/components/toast-context';
import {
  createAppointment,
  getDoctorSlots,
  getServiceSlots,
  listCatalogDoctors,
  listCatalogServices,
  listPatients,
} from '@/pages/admin/api';
import styles from '@/pages/admin/AppointmentPage.module.css';
import AdminLayout from '@/pages/admin/Layout';
import {
  formatDate,
  formatPhone,
  formatPrice,
  formatTime,
  fullName,
  monthEnd,
  SERVICE_CATEGORY,
  shortName,
  todayISO,
} from '@/utils/format';

const none = () => Promise.resolve(null);
const SLOT_GONE = new Set(['slot_unavailable', 'slot_in_past']);
const KINDS = [
  { value: 'doctor', label: 'К врачу' },
  { value: 'service', label: 'Анализы и процедуры' },
];

function Selected({ title, text, onChange }) {
  return (
    <Card>
      <div className={styles.selected}>
        <div>
          <p className={styles.title}>{title}</p>
          {text && <p className={styles.muted}>{text}</p>}
        </div>
        <Button variant="outline" onClick={onChange}>
          Изменить
        </Button>
      </div>
    </Card>
  );
}

function Choice({ title, text, onClick }) {
  return (
    <button type="button" className={styles.choice} onClick={onClick}>
      <span>
        <span className={styles.title}>{title}</span>
        {text && <span className={`${styles.muted} ${styles.block}`}>{text}</span>}
      </span>
      <ChevronRight size={18} aria-hidden="true" />
    </button>
  );
}

function PatientStep({ onSelect }) {
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const result = useApiData(query ? () => listPatients({ search: query, limit: 20 }) : none, [
    query,
  ]);

  return (
    <Card>
      <form
        className={styles.searchRow}
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(input.trim());
        }}
      >
        <TextField
          label="Пациент"
          placeholder="ФИО, телефон или email"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className={styles.grow}
        />
        <Button type="submit" icon={Search} disabled={!input.trim()}>
          Найти
        </Button>
      </form>
      {result.loading && <Spinner />}
      {result.error && <ErrorMessage onRetry={result.reload}>{result.error.message}</ErrorMessage>}
      {result.data?.items.length === 0 && <EmptyState title="Никого не нашли" />}
      {result.data && result.data.items.length > 0 && (
        <div className={styles.list}>
          {result.data.items.map((p) => (
            <Choice
              key={p.id}
              title={fullName(p)}
              text={[
                `№ ${p.medical_card_number}`,
                p.birth_date && formatDate(p.birth_date),
                p.phone && formatPhone(p.phone),
              ]
                .filter(Boolean)
                .join(' · ')}
              onClick={() => onSelect(p)}
            />
          ))}
          {result.data.total > result.data.items.length && (
            <p className={styles.muted}>Показаны первые 20 — уточните запрос.</p>
          )}
        </div>
      )}
    </Card>
  );
}

function OwnerStep({ onSelect }) {
  const [kind, setKind] = useState('doctor');
  const doctors = useApiData(kind === 'doctor' ? listCatalogDoctors : none, [kind]);
  const services = useApiData(kind === 'service' ? () => listCatalogServices() : none, [kind]);
  const list = kind === 'doctor' ? doctors : services;

  return (
    <Card>
      <Tabs items={KINDS} value={kind} onChange={setKind} label="Куда записать" />
      {list.loading && <Spinner />}
      {list.error && <ErrorMessage onRetry={list.reload}>{list.error.message}</ErrorMessage>}
      <div className={styles.list}>
        {kind === 'doctor' &&
          doctors.data?.map((d) => (
            <Choice
              key={d.id}
              title={fullName(d)}
              text={`${d.specialty.name} · ${formatPrice(d.consultation_price)}`}
              onClick={() =>
                onSelect({
                  doctor: d,
                  serviceId: d.consultation_service_id,
                  title: `${shortName(d)}, ${d.specialty.name.toLowerCase()}`,
                  price: d.consultation_price,
                })
              }
            />
          ))}
        {kind === 'service' &&
          services.data
            ?.filter((s) => s.category !== 'consultation')
            .map((s) => (
              <Choice
                key={s.id}
                title={s.name}
                text={`${SERVICE_CATEGORY[s.category]} · ${formatPrice(s.price)}`}
                onClick={() =>
                  onSelect({ doctor: null, serviceId: s.id, title: s.name, price: s.price })
                }
              />
            ))}
      </div>
    </Card>
  );
}

/**
 * Запись пациента по звонку: пациент → врач или услуга без врача → время → «Записать».
 * Новых пациентов добавляют в разделе «Пациенты».
 */
export default function BookPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const thisMonth = todayISO().slice(0, 7);
  const [patient, setPatient] = useState(null);
  const [owner, setOwner] = useState(null); // { doctor, serviceId, title, price }
  const [month, setMonth] = useState(thisMonth);
  const [date, setDate] = useState(null);
  const [slot, setSlot] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);

  const slots = useApiData(
    owner
      ? () => {
          const from = `${month}-01`;
          const to = monthEnd(month);
          return owner.doctor
            ? getDoctorSlots(owner.doctor.id, from, to)
            : getServiceSlots(owner.serviceId, from, to);
        }
      : none,
    [owner, month],
  );

  function chooseOwner(value) {
    setOwner(value);
    setMonth(thisMonth);
    setDate(null);
    setSlot(null);
  }

  async function book() {
    setSaving(true);
    try {
      const created = await createAppointment({
        patient_id: patient.id,
        schedule_id: slot.id,
        service_id: owner.serviceId,
      });
      toast('Пациент записан');
      navigate(`/admin/appointments/${created.id}`, { replace: true });
    } catch (e) {
      toast(e.message, 'error');
      setSaving(false);
      setConfirming(false);
      if (SLOT_GONE.has(e.code)) {
        setSlot(null);
        slots.reload();
      }
    }
  }

  const goBack = () => (location.key === 'default' ? navigate('/admin') : navigate(-1));

  return (
    <AdminLayout title="Запись по звонку" onBack={goBack}>
      <div className={styles.column}>
        {patient ? (
          <Selected
            title={fullName(patient)}
            text={`Медкарта № ${patient.medical_card_number}`}
            onChange={() => setPatient(null)}
          />
        ) : (
          <PatientStep onSelect={setPatient} />
        )}

        {patient &&
          (owner ? (
            <Selected
              title={owner.title}
              text={formatPrice(owner.price)}
              onChange={() => chooseOwner(null)}
            />
          ) : (
            <OwnerStep onSelect={chooseOwner} />
          ))}

        {patient && owner && (
          <>
            <SlotPicker
              month={month}
              minMonth={thisMonth}
              onMonthChange={(value) => {
                setMonth(value);
                setDate(null);
                setSlot(null);
              }}
              date={date}
              onDateChange={(value) => {
                setDate(value);
                setSlot(null);
              }}
              slots={slots.data}
              loading={slots.loading}
              error={slots.error}
              onRetry={slots.reload}
              slotId={slot?.id}
              onSlotChange={setSlot}
            />
            <Button
              variant="main"
              block
              icon={CalendarCheck}
              disabled={!slot}
              onClick={() => setConfirming(true)}
            >
              Записать
            </Button>
          </>
        )}

        <ConfirmDialog
          open={confirming}
          title="Записать пациента?"
          text={
            patient &&
            owner &&
            slot &&
            `${fullName(patient)} — ${owner.title}, ${formatDate(slot.work_date)} в ${formatTime(slot.start_time)}, каб. ${slot.cabinet}. ${formatPrice(owner.price)}`
          }
          confirmLabel="Записать"
          cancelLabel="Назад"
          loading={saving}
          onConfirm={book}
          onCancel={() => setConfirming(false)}
        />
      </div>
    </AdminLayout>
  );
}
