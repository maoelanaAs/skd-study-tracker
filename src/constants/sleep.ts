export interface SleepTarget {
  week: number;
  label: string;
  /** Teks target jam tidur malam. */
  bedtime: string;
  /** Batas atas jam tidur (menit sejak 00.00). Tidur pada atau sebelum batas ini dianggap sesuai target. */
  limitMinutes: number;
}

/** Target perbaikan jam tidur bertahap — SKPL FR-07. */
export const SLEEP_TARGETS: SleepTarget[] = [
  { week: 1, label: 'Minggu 1', bedtime: '≤ 00.30', limitMinutes: 30 },
  { week: 2, label: 'Minggu 2', bedtime: '≤ 00.00', limitMinutes: 0 },
  { week: 3, label: 'Minggu 3', bedtime: '≤ 23.30', limitMinutes: 1410 },
  { week: 4, label: 'Minggu 4', bedtime: '22.30–23.00', limitMinutes: 1380 },
  { week: 5, label: 'Minggu 5', bedtime: '22.00–22.30', limitMinutes: 1350 },
  { week: 6, label: 'Minggu 6', bedtime: '22.00–22.30', limitMinutes: 1350 },
];

export const SLEEP_MIN_HOURS = 7;
export const WEEKEND_WAKE_LIMIT = '≤ 08.30';

/** Durasi tidur minimal dalam menit. */
export const SLEEP_MIN_MINUTES = SLEEP_MIN_HOURS * 60;
/** Batas bangun akhir pekan: 08.30. */
export const WEEKEND_WAKE_LIMIT_MINUTES = 8 * 60 + 30;
