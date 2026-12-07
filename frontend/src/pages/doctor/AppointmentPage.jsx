import { CheckCircle2, FileText, ListChecks, UserCheck, UserX } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { useApiData } from '@/api/useApiData';
import Badge from '@/components/Badge';
import Button from '@/components/Button';
import Card from '@/components/Card';
import ConfirmDialog from '@/components/ConfirmDialog';
import ErrorMessage from '@/components/ErrorMessage';
import Notice from '@/components/Notice';
import Spinner from '@/components/Spinner';
import TextField from '@/components/TextField';
import { useToast } from '@/components/toast-context';
import {
  completeAppointment,
  getAppointment,
  getPatientCard,
  markNoShow,
  startAppointment,
} from '@/pages/doctor/api';
import styles from '@/pages/doctor/AppointmentPage.module.css';
import PrescriptionsEditor from '@/pages/doctor/components/PrescriptionsEditor';
import DoctorLayout from '@/pages/doctor/Layout';
import { toPrescriptionsPayload, validatePrescriptions } from '@/pages/doctor/prescriptions';
import {
  APPOINTMENT_STATUS,
  formatDate,
  formatTime,
  fullName,
  plural,
  slotStarted,
  todayISO,
} from '@/utils/format';

const none = () => Promise.resolve(null);

// Подсказки «Порядок консультации» из макета — разные для первичного и повторного приёма.
const STEPS = {
  first: [
    [
      'Знакомство и анамнез',
      'Подтвердите личность пациента. Уточните жалобы, анамнез и цель обращения.',
    ],
    ['Осмотр', 'Проведите осмотр. Внесите объективные данные и значимые находки в заключение.'],
    ['Предварительная оценка', 'Сформулируйте оценку или диагноз. Составьте план исследований.'],
    [
      'Рекомендации и назначения',
      'Оформите рекомендации и рецепты. Объясните пациенту следующие шаги.',
    ],
    ['Проверка и завершение', 'Проверьте заключение, обсудите итог с пациентом и завершите приём.'],
  ],
  repeat: [
    [
      'Предыдущий визит и результаты',
      'Откройте медкарту: прошлое заключение и новые результаты анализов.',
    ],
    ['Динамика состояния', 'Уточните изменения симптомов и ответ на прошлые рекомендации.'],
    ['Повторный осмотр и оценка', 'Проведите целевой осмотр, сравните данные и уточните оценку.'],
    ['Коррекция плана', 'Обновите назначения. Обсудите эффективность и срок следующего визита.'],
    ['Итоги и завершение', 'Проверьте заключение, сообщите итоги пациенту и завершите приём.'],
  ],
};

// Черновик заключения живёт во вкладке: случайное «Назад» или обновление его не стирают.
const draftKey = (id) => `econom-clinic.draft.appointment-${id}`;

function readDraft(id) {
  try {
    return JSON.parse(sessionStorage.getItem(draftKey(id)));
  } catch {
    return null;
  }
}

function writeDraft(id, draft) {
  try {
    if (draft) sessionStorage.setItem(draftKey(id), JSON.stringify(draft));
    else sessionStorage.removeItem(draftKey(id));
  } catch {
    // хранилище недоступно — работаем без черновика
  }
}

/** Приём у врача: «Пациент пришёл?» → заключение и рецепты → «Завершить приём». */
export default function AppointmentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const appointment = useApiData(() => getAppointment(id), [id]);
  const a = appointment.data;

  // Рецептов в ответе «запись врача» нет — у завершённого приёма берём их из медкарты пациента.
  const completed = a?.status === 'completed';
  const card = useApiData(completed ? () => getPatientCard(a.patient.id) : none, [
    completed,
    a?.patient.id,
  ]);
  const savedPrescriptions = card.data?.prescriptions.filter((p) => p.appointment_id === a.id);

  const [conclusion, setConclusion] = useState(() => readDraft(id)?.conclusion ?? '');
  const [prescriptions, setPrescriptions] = useState(() => readDraft(id)?.prescriptions ?? []);
  const [restored] = useState(() => Boolean(readDraft(id)));
  const [errors, setErrors] = useState({ conclusion: null, prescriptions: [] });
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState(null); // 'no-show' | 'complete' | null

  useEffect(() => {
    const empty = !conclusion.trim() && prescriptions.length === 0;
    writeDraft(id, empty ? null : { conclusion, prescriptions });
  }, [id, conclusion, prescriptions]);

  async function run(action, success) {
    setBusy(true);
    try {
      await action();
      if (success) toast(success);
      appointment.reload();
    } catch (e) {
      toast(e.message, 'error');
      // Статус успели поменять (например, приём уже завершён) — показать актуальный.
      if (e.code === 'invalid_status') appointment.reload();
    } finally {
      setBusy(false);
      setDialog(null);
    }
  }

  function askComplete() {
    const prescriptionErrors = validatePrescriptions(prescriptions);
    const conclusionError = conclusion.trim() ? null : 'Напишите заключение';
    setErrors({ conclusion: conclusionError, prescriptions: prescriptionErrors ?? [] });
    if (!conclusionError && !prescriptionErrors) setDialog('complete');
  }

  async function complete() {
    await run(async () => {
      await completeAppointment(a.id, {
        conclusion: conclusion.trim(),
        prescriptions: toPrescriptionsPayload(prescriptions),
      });
      writeDraft(id, null);
      setConclusion('');
      setPrescriptions([]);
    }, 'Приём завершён');
  }

  const title = a?.visit_type === 'repeat' ? 'Повторный приём' : 'Первичный приём';
  const canStart = a?.slot.work_date <= todayISO();
  const status = a && APPOINTMENT_STATUS[a.status];

  return (
    <DoctorLayout
      title={a ? title : 'Приём'}
      subtitle={a && fullName(a.patient)}
      onBack={() => navigate('/doctor/today')}
    >
      <div className={styles.column}>
        {appointment.loading && <Spinner />}
        {appointment.error && (
          <ErrorMessage onRetry={appointment.reload}>{appointment.error.message}</ErrorMessage>
        )}

        {a && (
          <>
            <Card>
              <div className={styles.patient}>
                <span className={styles.avatar} aria-hidden="true">
                  {a.patient.last_name[0]}
                  {a.patient.first_name[0]}
                </span>
                <div className={styles.patientInfo}>
                  <p className={styles.name}>{fullName(a.patient)}</p>
                  <p className={styles.muted}>
                    {a.patient.age != null &&
                      `${a.patient.age} ${plural(a.patient.age, ['год', 'года', 'лет'])} · `}
                    Медкарта № {a.patient.medical_card_number}
                  </p>
                </div>
                <Badge tone={status.tone}>{status.label}</Badge>
              </div>
              <p className={styles.muted}>
                {formatDate(a.slot.work_date)} · {formatTime(a.slot.start_time)} · кабинет{' '}
                {a.slot.cabinet} · {a.visit_type === 'repeat' ? 'повторная' : 'первая'} консультация
              </p>
              {a.previous_visit_date && (
                <p className={styles.muted}>
                  Предыдущий визит: {formatDate(a.previous_visit_date)}
                </p>
              )}
              <Link to={`/doctor/patients/${a.patient.id}`} className={styles.link}>
                <FileText size={16} aria-hidden="true" /> Медкарта пациента
              </Link>
            </Card>

            {a.status === 'planned' && (
              <Card>
                <p className={styles.heading}>Пациент пришёл?</p>
                <Button
                  variant="main"
                  icon={UserCheck}
                  block
                  loading={busy && !dialog}
                  disabled={!canStart}
                  onClick={() => run(() => startAppointment(a.id))}
                >
                  Да, начать приём
                </Button>
                {!canStart && <p className={styles.muted}>Начать можно в день приёма.</p>}
                {/* Неявку сервер принимает только после начала приёма — раньше её не констатировать. */}
                <Button
                  variant="danger"
                  icon={UserX}
                  block
                  disabled={!slotStarted(a.slot)}
                  onClick={() => setDialog('no-show')}
                >
                  Нет, не пришёл
                </Button>
                {!slotStarted(a.slot) && (
                  <p className={styles.muted}>
                    Отметить неявку можно после {formatTime(a.slot.start_time)}.
                  </p>
                )}
              </Card>
            )}

            {a.status === 'in_progress' && (
              <>
                <Card>
                  <p className={styles.heading}>
                    <ListChecks size={18} aria-hidden="true" /> Порядок консультации
                  </p>
                  <ol className={styles.steps}>
                    {STEPS[a.visit_type].map(([step, hint]) => (
                      <li key={step}>
                        <p className={styles.stepTitle}>{step}</p>
                        <p className={styles.muted}>{hint}</p>
                      </li>
                    ))}
                  </ol>
                </Card>

                {restored && (
                  <Notice title="Восстановлен черновик">
                    Заключение и рецепты, которые вы начали заполнять, сохранились.
                  </Notice>
                )}
                <Card>
                  <TextField
                    as="textarea"
                    label="Заключение"
                    rows={6}
                    value={conclusion}
                    onChange={(e) => {
                      setConclusion(e.target.value);
                      setErrors((prev) => ({ ...prev, conclusion: null }));
                    }}
                    error={errors.conclusion}
                  />
                </Card>
                <Card>
                  <p className={styles.heading}>Рецепты</p>
                  <PrescriptionsEditor
                    value={prescriptions}
                    onChange={(rows) => {
                      setPrescriptions(rows);
                      setErrors((prev) => ({ ...prev, prescriptions: [] }));
                    }}
                    errors={errors.prescriptions}
                    disabled={busy}
                  />
                </Card>
                <Button variant="main" icon={CheckCircle2} block onClick={askComplete}>
                  Завершить приём
                </Button>
              </>
            )}

            {completed && (
              <>
                <Card>
                  <p className={styles.heading}>Заключение</p>
                  <p className={styles.text}>{a.conclusion}</p>
                </Card>
                <Card>
                  <p className={styles.heading}>Рецепты</p>
                  {card.loading && <Spinner />}
                  {savedPrescriptions?.length === 0 && (
                    <p className={styles.muted}>Рецепты не выписаны.</p>
                  )}
                  {savedPrescriptions?.map((p) => (
                    <div key={p.id} className={styles.prescription}>
                      <p className={styles.stepTitle}>
                        {p.medicine}
                        {p.dosage && `, ${p.dosage}`}
                      </p>
                      {p.instructions && <p className={styles.text}>{p.instructions}</p>}
                      {p.valid_until && (
                        <p className={styles.muted}>Действует до {formatDate(p.valid_until)}</p>
                      )}
                    </div>
                  ))}
                </Card>
                <Button as={Link} to="/doctor/today" variant="outline" block>
                  К очереди на сегодня
                </Button>
              </>
            )}

            {(a.status === 'no_show' || a.status === 'canceled') && (
              <Notice title={a.status === 'no_show' ? 'Пациент не пришёл' : 'Запись отменена'}>
                {a.status === 'canceled' && a.cancel_reason
                  ? `Причина: ${a.cancel_reason}`
                  : 'Действий по этой записи больше нет.'}
              </Notice>
            )}
          </>
        )}
      </div>

      <ConfirmDialog
        open={dialog === 'no-show'}
        title="Пациент не пришёл?"
        text="Запись получит статус «Не пришёл». Отменить это действие нельзя."
        confirmLabel="Да, не пришёл"
        danger
        loading={busy}
        onConfirm={() => run(() => markNoShow(a.id), 'Отмечено: пациент не пришёл')}
        onCancel={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog === 'complete'}
        title="Завершить приём?"
        text={`Заключение и ${prescriptions.length} ${plural(prescriptions.length, ['рецепт', 'рецепта', 'рецептов'])} увидит пациент. Изменить их после завершения нельзя.`}
        confirmLabel="Завершить"
        loading={busy}
        onConfirm={complete}
        onCancel={() => setDialog(null)}
      />
    </DoctorLayout>
  );
}
