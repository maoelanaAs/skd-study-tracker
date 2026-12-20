import { SUBMATERI } from '@/constants/submateri';
import type { Snapshot } from '@/types';
import { convertLegacy, isLegacyAppData } from './legacy';
import { emptySnapshot, KEY_FIELD, TABLES } from './schema';

export interface BackupV2 extends Snapshot {
  app: 'skd-study-tracker';
  version: 2;
  exportedAt: string;
}

export function buildBackup(s: Snapshot, exportedAt: string): BackupV2 {
  return { app: 'skd-study-tracker', version: 2, exportedAt, ...s };
}

const DAY_TYPES = ['INTI_TIU', 'INTI_TWK', 'PART_TIME', 'JUMAT_BEBAS', 'JUMAT_PT', 'WEEKEND_PT', 'WEEKEND_TO'];
const CATS = ['TWK', 'TIU', 'TKP'];
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const numOrNull = (v: unknown) => v === null || isNum(v);

const VALID: Record<keyof Snapshot, (r: Record<string, unknown>) => boolean> = {
  dayPlans: (r) => isStr(r.date) && DAY_TYPES.includes(r.dayType as string),
  checklists: (r) => isStr(r.date) && isObj(r.checks),
  tasks: (r) => isStr(r.id) && isNum(r.week) && isStr(r.title) && typeof r.done === 'boolean',
  drillings: (r) =>
    isStr(r.id) && isStr(r.date) && CATS.includes(r.category as string) &&
    (r.submateriId === null || SUBMATERI.some((s) => s.id === r.submateriId)) &&
    isNum(r.totalQuestions) && isNum(r.correctCount) && isNum(r.wrongCount) && isNum(r.blankCount) && isNum(r.durationMinutes),
  tryouts: (r) => isStr(r.id) && isStr(r.title) && numOrNull(r.twkScore) && numOrNull(r.tiuScore) && numOrNull(r.tkpScore) && (r.date === null || isStr(r.date)),
  sleeps: (r) => isStr(r.id) && isStr(r.date) && isStr(r.sleepTime) && isStr(r.wakeTime),
  errors: (r) => isStr(r.id),
};

export type ParseResult =
  | { ok: true; snapshot: Snapshot; source: 'v1' | 'v2'; warnings: string[] }
  | { ok: false; message: string };

/** Membaca cadangan v2 (format baru) atau v1 (ekspor Fase 1). Baris tidak valid dibuang dan dilaporkan. */
export function parseBackup(text: string, nowIso: string): ParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, message: 'Berkas tidak dapat dibaca sebagai JSON.' };
  }
  if (isLegacyAppData(parsed)) {
    const { snapshot, notes } = convertLegacy(parsed, nowIso);
    return { ok: true, snapshot, source: 'v1', warnings: notes };
  }
  if (!isObj(parsed) || parsed.app !== 'skd-study-tracker' || parsed.version !== 2) {
    return { ok: false, message: 'Berkas bukan cadangan SKD Tracker (versi 1 atau 2).' };
  }
  const snap = emptySnapshot();
  const warnings: string[] = [];
  for (const t of TABLES) {
    const rows = parsed[t];
    if (rows === undefined) continue;
    if (!Array.isArray(rows)) return { ok: false, message: `Bagian "${t}" pada cadangan tidak valid.` };
    const seen = new Set<string>();
    let dropped = 0;
    const good = rows.filter((r): r is Record<string, unknown> => {
      const ok = isObj(r) && VALID[t](r) && !seen.has(String(r[KEY_FIELD[t]]));
      if (ok) seen.add(String((r as Record<string, unknown>)[KEY_FIELD[t]]));
      else dropped++;
      return ok;
    });
    if (t === 'sleeps') {
      // Satu catatan per malam (indeks unik pada tanggal).
      const byDate = new Map<string, Record<string, unknown>>();
      for (const r of good) byDate.set(String(r.date), r);
      if (byDate.size < good.length) { dropped += good.length - byDate.size; good.splice(0, good.length, ...byDate.values()); }
    }
    if (dropped) warnings.push(`${dropped} baris "${t}" dibuang karena tidak valid atau duplikat.`);
    (snap[t] as unknown[]) = good;
  }
  return { ok: true, snapshot: snap, source: 'v2', warnings };
}
