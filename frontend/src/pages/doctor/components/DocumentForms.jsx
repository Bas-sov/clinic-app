import { Plus } from 'lucide-react';
import { useState } from 'react';

import Button from '@/components/Button';
import TextField from '@/components/TextField';
import { useToast } from '@/components/toast-context';
import styles from '@/pages/doctor/PatientCardPage.module.css';
import { todayISO } from '@/utils/format';

/*
  Формы «Добавить анализ / больничный / справку» для медкарты.
  Не знают, чей это кабинет: сохранение приходит через onCreate(data) — так их сможет взять
  и администратор (у него те же действия, но другие адреса API).
*/

// Ошибки сервера, у которых есть «своё» поле в форме.
const SERVER_FIELD = {
  number_taken: 'number',
  date_in_future: 'analysis_date',
};

function useDocumentForm({ initial, validate, toPayload, onCreate, onCreated, success }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  function field(name) {
    return {
      value: form[name],
      error: errors[name],
      onChange: (e) => {
        setForm((prev) => ({ ...prev, [name]: e.target.value }));
        setErrors((prev) => ({ ...prev, [name]: null, common: null }));
      },
    };
  }

  function close() {
    setOpen(false);
    setForm(initial);
    setErrors({});
  }

  async function submit(event) {
    event.preventDefault();
    const found = validate(form);
    if (Object.values(found).some(Boolean)) {
      setErrors(found);
      return;
    }
    setSaving(true);
    try {
      await onCreate(toPayload(form));
      toast(success);
      close();
      onCreated();
    } catch (e) {
      const own = SERVER_FIELD[e.code];
      if (own) setErrors({ [own]: e.message });
      else {
        const fieldErrors = Object.fromEntries(
          Object.keys(initial).map((name) => [name, e.fieldError?.(name)]),
        );
        const hasField = Object.values(fieldErrors).some(Boolean);
        // Проверки «дата окончания раньше начала» сервер отдаёт без поля — показываем текстом.
        setErrors({ ...fieldErrors, common: hasField ? null : e.message });
      }
    } finally {
      setSaving(false);
    }
  }

  return { open, setOpen, field, close, submit, saving, errors };
}

function FormShell({ addLabel, state, children }) {
  if (!state.open) {
    return (
      <Button variant="soft" icon={Plus} block onClick={() => state.setOpen(true)}>
        {addLabel}
      </Button>
    );
  }
  return (
    <form className={styles.inlineForm} onSubmit={state.submit} noValidate>
      {children}
      {state.errors.common && (
        <p className={styles.formError} role="alert">
          {state.errors.common}
        </p>
      )}
      <div className={styles.actions}>
        <Button variant="outline" onClick={state.close} disabled={state.saving}>
          Отмена
        </Button>
        <Button type="submit" variant="main" loading={state.saving}>
          Сохранить
        </Button>
      </div>
    </form>
  );
}

const opt = (value) => value.trim() || null;

export function AddAnalysisForm({ onCreate, onCreated }) {
  const state = useDocumentForm({
    initial: { name: '', analysis_date: todayISO(), result: '', comment: '' },
    validate: (f) => ({
      name: f.name.trim() ? null : 'Укажите название анализа',
      analysis_date: !f.analysis_date
        ? 'Укажите дату'
        : f.analysis_date > todayISO()
          ? 'Дата не может быть в будущем'
          : null,
    }),
    toPayload: (f) => ({
      name: f.name.trim(),
      analysis_date: f.analysis_date,
      result: opt(f.result),
      comment: opt(f.comment),
    }),
    onCreate,
    onCreated,
    success: 'Анализ добавлен',
  });

  return (
    <FormShell addLabel="Добавить анализ" state={state}>
      <TextField label="Название" placeholder="Общий анализ крови" {...state.field('name')} />
      <TextField label="Дата" type="date" max={todayISO()} {...state.field('analysis_date')} />
      <TextField
        as="textarea"
        label="Результат"
        hint="Пусто — анализ «В работе», заполните позже"
        {...state.field('result')}
      />
      <TextField
        as="textarea"
        label="Комментарий"
        hint="Необязательно"
        {...state.field('comment')}
      />
    </FormShell>
  );
}

export function AddSickLeaveForm({ onCreate, onCreated }) {
  const state = useDocumentForm({
    initial: { number: '', start_date: todayISO(), end_date: '', diagnosis: '' },
    validate: (f) => ({
      start_date: f.start_date ? null : 'Укажите дату начала',
      end_date: !f.end_date
        ? 'Укажите дату окончания'
        : f.start_date && f.end_date < f.start_date
          ? 'Окончание не может быть раньше начала'
          : null,
    }),
    toPayload: (f) => ({
      number: opt(f.number),
      start_date: f.start_date,
      end_date: f.end_date,
      diagnosis: opt(f.diagnosis),
    }),
    onCreate,
    onCreated,
    success: 'Больничный добавлен',
  });

  return (
    <FormShell addLabel="Добавить больничный" state={state}>
      <TextField label="Номер" hint="Необязательно, уникален" {...state.field('number')} />
      <div className={styles.pair}>
        <TextField label="С" type="date" {...state.field('start_date')} />
        <TextField label="По" type="date" {...state.field('end_date')} />
      </div>
      <TextField label="Диагноз" placeholder="ОРВИ (J06.9)" {...state.field('diagnosis')} />
    </FormShell>
  );
}

export function AddCertificateForm({ onCreate, onCreated }) {
  const state = useDocumentForm({
    initial: { type: '', issue_date: todayISO(), valid_until: '', description: '' },
    validate: (f) => ({
      type: f.type.trim() ? null : 'Укажите тип справки',
      issue_date: f.issue_date ? null : 'Укажите дату выдачи',
      valid_until:
        f.valid_until && f.issue_date && f.valid_until < f.issue_date
          ? 'Срок действия раньше даты выдачи'
          : null,
    }),
    toPayload: (f) => ({
      type: f.type.trim(),
      issue_date: f.issue_date,
      valid_until: f.valid_until || null,
      description: opt(f.description),
    }),
    onCreate,
    onCreated,
    success: 'Справка добавлена',
  });

  return (
    <FormShell addLabel="Добавить справку" state={state}>
      <TextField label="Тип" placeholder="Справка для бассейна" {...state.field('type')} />
      <div className={styles.pair}>
        <TextField label="Дата выдачи" type="date" {...state.field('issue_date')} />
        <TextField
          label="Действует до"
          type="date"
          hint="Необязательно"
          {...state.field('valid_until')}
        />
      </div>
      <TextField
        as="textarea"
        label="Описание"
        hint="Необязательно"
        {...state.field('description')}
      />
    </FormShell>
  );
}
