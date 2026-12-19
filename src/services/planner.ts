import { DAY_OPTIONS, DEFAULT_DAY_TYPES } from '@/constants/schedule';
import type { AppData, DayType } from '@/types';
import { toKey, weekdayIndex } from './dates';

export function dayTypeFor(data: AppData, date: Date): DayType {
  return data.dayTypes[toKey(date)] ?? DEFAULT_DAY_TYPES[weekdayIndex(date)];
}

export function allowedDayTypes(date: Date): DayType[] {
  return DAY_OPTIONS[weekdayIndex(date)];
}

/** Aturan SKPL FR-02 untuk satu pekan (Senin–Minggu). Mengembalikan daftar pelanggaran. */
export function validateWeek(types: DayType[]): string[] {
  const issues: string[] = [];
  const weekdays = types.slice(0, 4);
  const count = (list: DayType[], t: DayType) => list.filter((x) => x === t).length;
  if (count(weekdays, 'INTI_TIU') !== 1) issues.push('Senin–Kamis perlu tepat 1 hari Belajar Inti TIU.');
  if (count(weekdays, 'INTI_TWK') !== 1) issues.push('Senin–Kamis perlu tepat 1 hari Belajar Inti TWK.');
  if (count(weekdays, 'PART_TIME') !== 2) issues.push('Senin–Kamis perlu tepat 2 hari Part-Time.');
  const weekend = types.slice(5, 7);
  if (count(weekend, 'WEEKEND_PT') !== 1 || count(weekend, 'WEEKEND_TO') !== 1) {
    issues.push('Akhir pekan perlu 1 hari Part-Time dan 1 hari Tryout.');
  }
  return issues;
}
