// Форматирование для экранов. Даты с сервера: 'YYYY-MM-DD', время: 'HH:MM:SS', цены: '1500.00'.

const MONTHS_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];
const WEEKDAYS = [
  'воскресенье',
  'понедельник',
  'вторник',
  'среда',
  'четверг',
  'пятница',
  'суббота',
];

function parseDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** '2026-11-12' → '12 ноября 2026'. */
export function formatDate(iso, { withYear = true } = {}) {
  const date = parseDate(iso);
  const base = `${date.getDate()} ${MONTHS_GENITIVE[date.getMonth()]}`;
  return withYear ? `${base} ${date.getFullYear()}` : base;
}

/** '2026-11-12' → 'четверг'. */
export function formatWeekday(iso) {
  return WEEKDAYS[parseDate(iso).getDay()];
}

/** '08:30:00' → '08:30'. */
export function formatTime(time) {
  return time.slice(0, 5);
}

/** '1500.00' → '1 500 ₽'. */
export function formatPrice(value) {
  return `${Number(value).toLocaleString('ru-RU', { maximumFractionDigits: 2 })} ₽`;
}

/** Сегодняшняя дата по часам устройства в формате 'YYYY-MM-DD'. */
export function todayISO() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * Наступило ли время приёма по часам клиники. Расписание хранится по московскому времени,
 * поэтому сравниваем с Москвой, а не с часами устройства (оно может быть в другом поясе).
 */
export function slotStarted(slot) {
  // sv-SE даёт формат 'YYYY-MM-DD HH:MM', который можно сравнивать как строку.
  const now = new Date().toLocaleString('sv-SE', {
    timeZone: 'Europe/Moscow',
    hour12: false,
  });
  return `${slot.work_date} ${slot.start_time.slice(0, 5)}` <= now.slice(0, 16);
}

/** '2026-11' → '2026-12' (shift = 1) или '2026-10' (shift = -1). */
export function shiftMonth(month, shift) {
  const [y, m] = month.split('-').map(Number);
  const date = new Date(y, m - 1 + shift, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

/** Последний день месяца: '2026-11' → '2026-11-30'. */
export function monthEnd(month) {
  const [y, m] = month.split('-').map(Number);
  return `${month}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`;
}

/** Склонение: plural(14, ['год', 'года', 'лет']) → 'лет'. */
export function plural(n, [one, few, many]) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

/** '+79161284053' → '+7 916 128-40-53'. Другие номера возвращает как есть. */
export function formatPhone(phone) {
  const match = /^\+7(\d{3})(\d{3})(\d{2})(\d{2})$/.exec(phone ?? '');
  return match ? `+7 ${match[1]} ${match[2]}-${match[3]}-${match[4]}` : phone;
}

/** Фамилия Имя Отчество одной строкой. */
export function fullName(person) {
  return [person.last_name, person.first_name, person.middle_name].filter(Boolean).join(' ');
}

/** Фамилия и инициалы: 'Соколова Е. В.'. */
export function shortName(person) {
  const initials = [person.first_name, person.middle_name]
    .filter(Boolean)
    .map((part) => `${part[0]}.`)
    .join(' ');
  return `${person.last_name} ${initials}`.trim();
}

/** Категории услуг из бэкенда (ServiceCategory). */
export const SERVICE_CATEGORY = {
  consultation: 'Консультация',
  analysis: 'Лаборатория',
  procedure: 'Процедура',
};

/** Кто отменил запись (CancelInitiator). */
export const CANCELED_BY = {
  patient: 'Пациент',
  administrator: 'Администратор',
};

/** Подписи и цвета статусов записи для <Badge tone=...>. */
export const APPOINTMENT_STATUS = {
  planned: { label: 'Запланирована', tone: 'success' },
  in_progress: { label: 'Приём идёт', tone: 'success' },
  completed: { label: 'Завершена', tone: 'neutral' },
  no_show: { label: 'Не пришёл', tone: 'danger' },
  canceled: { label: 'Отменена', tone: 'danger' },
};
