// Проверка параметров адреса экранов записи: адрес можно набрать вручную или открыть старой закладкой.

export const isId = (value) => /^\d+$/.test(value ?? '');
export const isISODate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value ?? '');

/** Месяц календаря из адреса: ?month=, иначе месяц выбранной даты, иначе текущий. */
export function monthFrom(params, date, fallback) {
  const month = params.get('month');
  if (/^\d{4}-(0[1-9]|1[0-2])$/.test(month ?? '')) return month;
  return date ? date.slice(0, 7) : fallback;
}
