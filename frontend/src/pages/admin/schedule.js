import { fullName } from '@/utils/format';

/** Значение «без врача» в выборе «чьё расписание» и в адресе (?doctor=none). */
export const NO_DOCTOR = 'none';
export const PROCEDURE_CABINET = '107';

/** Варианты «чьё расписание»: врачи и слоты без врача (процедурный кабинет). */
export function ownerOptions(doctors) {
  return [
    ...(doctors ?? []).map((d) => ({
      value: String(d.id),
      label: `${fullName(d)} — ${d.specialty.name.toLowerCase()}`,
    })),
    { value: NO_DOCTOR, label: 'Без врача (процедурный кабинет)' },
  ];
}
