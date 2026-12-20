import { getChecklistTemplate } from '@/constants/schedule';
import type { AppData, DayType } from '@/types';
import { parseKey } from './dates';
import { dayTypeFor } from './planner';

export interface ChecklistProgress {
  done: number;
  total: number;
  pct: number;
}

export function checklistProgress(data: Pick<AppData, 'dayPlans' | 'checklists'>, dateKey: string): ChecklistProgress {
  const template = getChecklistTemplate(dayTypeFor(data, parseKey(dateKey)));
  const checks = data.checklists[dateKey]?.checks ?? {};
  const done = template.filter((i) => checks[i.id]).length;
  return { done, total: template.length, pct: template.length ? (done / template.length) * 100 : 0 };
}

export interface ChecklistHistoryRow extends ChecklistProgress {
  date: string;
  dayType: DayType;
}

/** Riwayat: semua tanggal yang punya catatan centang, terbaru lebih dulu. Tidak ada tanggal yang hilang saat hari berganti. */
export function checklistHistory(data: Pick<AppData, 'dayPlans' | 'checklists'>): ChecklistHistoryRow[] {
  return Object.keys(data.checklists)
    .filter((k) => Object.values(data.checklists[k].checks).some(Boolean))
    .sort()
    .reverse()
    .map((date) => ({ date, dayType: dayTypeFor(data, parseKey(date)), ...checklistProgress(data, date) }));
}
