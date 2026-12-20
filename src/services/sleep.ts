import { SLEEP_MIN_MINUTES, SLEEP_TARGETS, WEEKEND_WAKE_LIMIT_MINUTES } from '@/constants/sleep';
import type { SleepLog } from '@/types';
import { addDays, getWeekInfo, parseKey, weekdayIndex } from './dates';
import type { FieldErrors } from './drilling';

/** "HH:mm" → menit sejak 00.00, atau null bila tidak valid. */
export function parseHM(s: string): number | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(s);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** Durasi tidur dengan penanganan lewat tengah malam. Waktu bangun selalu setelah waktu tidur (maks < 24 jam). */
export function sleepDurationMinutes(sleepTime: string, wakeTime: string): number | null {
  const a = parseHM(sleepTime);
  const b = parseHM(wakeTime);
  if (a === null || b === null || a === b) return null;
  return (b - a + 1440) % 1440;
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return m === 0 ? `${h} jam` : `${h} jam ${m} mnt`;
}

export function validateSleep(
  i: { date: string; sleepTime: string; wakeTime: string },
  today: string,
  existing: SleepLog[],
  editingId: string | null,
): FieldErrors {
  const e: FieldErrors = {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(i.date)) e.date = 'Tanggal wajib diisi.';
  else if (i.date > today) e.date = 'Tanggal tidak boleh di masa depan.';
  else if (existing.some((s) => s.date === i.date && s.id !== editingId)) e.date = 'Sudah ada catatan untuk malam ini. Ubah catatan yang ada.';
  if (parseHM(i.sleepTime) === null) e.sleepTime = 'Isi waktu tidur (JJ:MM).';
  if (parseHM(i.wakeTime) === null) e.wakeTime = 'Isi waktu bangun (JJ:MM).';
  if (!e.sleepTime && !e.wakeTime && i.sleepTime === i.wakeTime) e.wakeTime = 'Waktu bangun tidak boleh sama dengan waktu tidur.';
  return e;
}

/** Menit sejak pukul 18.00, agar jam dini hari (00.30) terurut setelah 23.30. */
const eveningScale = (m: number) => (m - 18 * 60 + 1440) % 1440;

export interface SleepEvaluation {
  minutes: number;
  week: number;
  /** null bila pekan tidak punya target (Persiapan Awal / setelah Minggu 6). */
  bedtimeOnTarget: boolean | null;
  durationOk: boolean;
  /** null bila tidak bangun di akhir pekan. */
  weekendWakeOk: boolean | null;
}

/** Asumsi: waktu tidur berada di rentang 18.00–05.59; bangun terjadi pada tanggal berikutnya. */
export function evaluateSleep(log: SleepLog): SleepEvaluation | null {
  const minutes = sleepDurationMinutes(log.sleepTime, log.wakeTime);
  const bed = parseHM(log.sleepTime);
  const wake = parseHM(log.wakeTime);
  if (minutes === null || bed === null || wake === null) return null;
  const night = parseKey(log.date);
  const week = getWeekInfo(night).week;
  const target = SLEEP_TARGETS.find((t) => t.week === week);
  const wakeDay = addDays(night, 1);
  const wd = weekdayIndex(wakeDay);
  return {
    minutes,
    week,
    bedtimeOnTarget: target ? eveningScale(bed) <= eveningScale(target.limitMinutes) : null,
    durationOk: minutes >= SLEEP_MIN_MINUTES,
    weekendWakeOk: wd >= 5 ? wake <= WEEKEND_WAKE_LIMIT_MINUTES : null,
  };
}

export interface WeekSleepStats {
  week: number;
  nights: number;
  avgMinutes: number;
  targetNights: number;
  onTarget: number;
  durationOk: number;
}

/** Rata-rata hanya dari malam yang tercatat (malam kosong tidak dihitung sebagai nol). */
export function weeklySleepStats(logs: SleepLog[]): WeekSleepStats[] {
  const map = new Map<number, { total: number; n: number; tn: number; on: number; dok: number }>();
  for (const l of logs) {
    const ev = evaluateSleep(l);
    if (!ev) continue;
    const a = map.get(ev.week) ?? { total: 0, n: 0, tn: 0, on: 0, dok: 0 };
    a.total += ev.minutes;
    a.n++;
    if (ev.bedtimeOnTarget !== null) {
      a.tn++;
      if (ev.bedtimeOnTarget) a.on++;
    }
    if (ev.durationOk) a.dok++;
    map.set(ev.week, a);
  }
  return [...map.entries()]
    .sort((x, y) => x[0] - y[0])
    .map(([week, a]) => ({ week, nights: a.n, avgMinutes: a.total / a.n, targetNights: a.tn, onTarget: a.on, durationOk: a.dok }));
}

export const sortSleeps = (list: SleepLog[]) => [...list].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
