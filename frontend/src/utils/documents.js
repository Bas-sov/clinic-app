// Словарь документов медкарты — общий для пациента, врача и администратора,
// чтобы все роли называли виды и статусы одинаково. kind — как в адресах API.

import { formatDate } from '@/utils/format';

export const DOCUMENT_KINDS = {
  analyses: { title: 'Анализы', empty: 'Анализов пока нет' },
  'sick-leaves': { title: 'Больничные', empty: 'Больничных листов пока нет' },
  certificates: { title: 'Справки', empty: 'Справок пока нет' },
  prescriptions: { title: 'Рецепты', empty: 'Рецептов пока нет' },
};

/** Статусы документов для <Badge tone=...>. */
export const DOCUMENT_STATUS = {
  processing: { label: 'В работе', tone: 'neutral' },
  ready: { label: 'Готов', tone: 'success' },
  open: { label: 'Открыт', tone: 'success' },
  closed: { label: 'Закрыт', tone: 'neutral' },
  active: { label: 'Действует', tone: 'success' },
  expired: { label: 'Истёк', tone: 'danger' },
};

/** Заголовок карточки документа. */
export function documentTitle(kind, doc) {
  switch (kind) {
    case 'analyses':
      return doc.name;
    case 'sick-leaves':
      return doc.number ? `Больничный № ${doc.number}` : 'Больничный лист';
    case 'certificates':
      return doc.type;
    case 'prescriptions':
      return doc.medicine;
    default:
      return 'Документ';
  }
}

// Функции, а не готовые массивы: поля есть только у своего вида документа.
const ROWS = {
  analyses: (doc) => [
    ['Дата', formatDate(doc.analysis_date)],
    ['Результат', doc.result],
    ['Комментарий', doc.comment],
  ],
  'sick-leaves': (doc) => [
    ['Период', `${formatDate(doc.start_date)} — ${formatDate(doc.end_date)}`],
    ['Диагноз', doc.diagnosis],
  ],
  certificates: (doc) => [
    ['Дата выдачи', formatDate(doc.issue_date)],
    ['Действует до', doc.valid_until && formatDate(doc.valid_until)],
    ['Описание', doc.description],
  ],
  prescriptions: (doc) => [
    ['Дата', formatDate(doc.prescription_date)],
    ['Дозировка', doc.dosage],
    ['Как принимать', doc.instructions],
    ['Действует до', doc.valid_until && formatDate(doc.valid_until)],
  ],
};

/** Строки «подпись — значение» для карточки; пустые поля пропускаются. */
export function documentRows(kind, doc) {
  return (ROWS[kind]?.(doc) ?? []).filter(([, value]) => value);
}
