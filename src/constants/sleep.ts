export interface SleepTarget {
  week: number;
  label: string;
  /** Teks target jam tidur malam. */
  bedtime: string;
}

/** Target perbaikan jam tidur bertahap — SKPL FR-07. */
export const SLEEP_TARGETS: SleepTarget[] = [
  { week: 1, label: 'Minggu 1', bedtime: '≤ 00.30' },
  { week: 2, label: 'Minggu 2', bedtime: '≤ 00.00' },
  { week: 3, label: 'Minggu 3', bedtime: '≤ 23.30' },
  { week: 4, label: 'Minggu 4', bedtime: '22.30–23.00' },
  { week: 5, label: 'Minggu 5', bedtime: '22.00–22.30' },
  { week: 6, label: 'Minggu 6', bedtime: '22.00–22.30' },
];

export const SLEEP_MIN_HOURS = 7;
export const WEEKEND_WAKE_LIMIT = '≤ 08.30';
