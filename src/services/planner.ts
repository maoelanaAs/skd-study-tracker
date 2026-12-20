import { DAY_OPTIONS, DEFAULT_DAY_TYPES } from '@/constants/schedule';
import type { AppData, DayType } from '@/types';
import { toKey, weekdayIndex } from './dates';

export function dayTypeFor(data: Pick<AppData, 'dayPlans'>, date: Date): DayType {
  return data.dayPlans[toKey(date)] ?? DEFAULT_DAY_TYPES[weekdayIndex(date)];
}

export function allowedDayTypes(date: Date): DayType[] {
  return DAY_OPTIONS[weekdayIndex(date)];
}

/** Aturan SKPL FR-02 untuk satu pekan (Senin–Minggu). Mengembalikan daftar pelanggaran yang spesifik. */
export function validateWeek(types: DayType[]): string[] {
  const issues: string[] = [];
  const count = (list: DayType[], t: DayType) => list.filter((x) => x === t).length;
  const weekdays = types.slice(0, 4);
  const rules: [DayType, string, number][] = [
    ['INTI_TIU', 'Belajar Inti TIU', 1],
    ['INTI_TWK', 'Belajar Inti TWK', 1],
    ['PART_TIME', 'Part-Time', 2],
  ];
  for (const [t, name, want] of rules) {
    const n = count(weekdays, t);
    if (n !== want) issues.push(`Senin–Kamis ada ${n} hari ${name}, seharusnya ${want}.`);
  }
  const weekend = types.slice(5, 7);
  const pt = count(weekend, 'WEEKEND_PT');
  const to = count(weekend, 'WEEKEND_TO');
  if (pt !== 1) issues.push(`Akhir pekan ada ${pt} hari Part-Time, seharusnya 1.`);
  if (to !== 1) issues.push(`Akhir pekan ada ${to} hari Tryout, seharusnya 1.`);
  return issues;
}

/** Dua hari dapat ditukar bila tipe masing-masing diizinkan pada hari lawannya. */
export function canSwapDays(data: Pick<AppData, 'dayPlans'>, a: Date, b: Date): boolean {
  if (toKey(a) === toKey(b)) return false;
  const ta = dayTypeFor(data, a);
  const tb = dayTypeFor(data, b);
  return allowedDayTypes(a).includes(tb) && allowedDayTypes(b).includes(ta);
}

/** Hasil penukaran sebagai pasangan {tanggal: tipe}; null bila tidak diizinkan atau tidak ada perubahan. */
export function swapDayTypes(data: Pick<AppData, 'dayPlans'>, a: Date, b: Date): Record<string, DayType> | null {
  if (!canSwapDays(data, a, b)) return null;
  const ta = dayTypeFor(data, a);
  const tb = dayTypeFor(data, b);
  if (ta === tb) return null;
  return { [toKey(a)]: tb, [toKey(b)]: ta };
}
