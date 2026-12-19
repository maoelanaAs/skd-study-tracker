import { PROGRAM } from '@/constants/config';

const pad = (n: number) => String(n).padStart(2, '0');

export const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const parseKey = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export const diffDays = (from: Date, to: Date) =>
  Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / 86_400_000);

/** 0 = Senin … 6 = Minggu */
export const weekdayIndex = (d: Date) => (d.getDay() + 6) % 7;

export const mondayOf = (d: Date) => addDays(startOfDay(d), -weekdayIndex(d));

export type Phase = 'persiapan' | 'belajar' | 'ujian';

export interface WeekInfo {
  phase: Phase;
  /** 0 = Persiapan Awal, 1–6 = Minggu 1–6, 7 = periode SKD. */
  week: number;
  label: string;
}

export function getWeekInfo(date: Date): WeekInfo {
  const start = parseKey(PROGRAM.start);
  const end = parseKey(PROGRAM.end);
  const offset = diffDays(start, date);
  if (offset < 0) return { phase: 'persiapan', week: 0, label: 'Persiapan Awal' };
  if (diffDays(end, date) > 0) return { phase: 'ujian', week: 7, label: 'Periode SKD' };
  const week = Math.min(6, Math.floor(offset / 7) + 1);
  return { phase: 'belajar', week, label: `Minggu ${week}` };
}

export function daysUntilExam(today: Date) {
  return diffDays(today, parseKey(PROGRAM.examStart));
}

const dateFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' });
const dateLongFmt = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const weekdayFmt = new Intl.DateTimeFormat('id-ID', { weekday: 'short' });

export const formatShort = (d: Date) => dateFmt.format(d);
export const formatLong = (d: Date) => dateLongFmt.format(d);
export const formatWeekday = (d: Date) => weekdayFmt.format(d);
