import { BASELINE_TRYOUT_ID, createBaselineTryout } from '@/constants/baseline';
import { ROADMAP } from '@/constants/roadmap';
import { SUBMATERI } from '@/constants/submateri';
import type { Category, DayType, ErrorLogEntry, EvalType, PackageSlot, RoadmapTask, Snapshot, TryoutRecord } from '@/types';
import { emptySnapshot } from './schema';

/** Bentuk data Fase 1 di localStorage (kunci skd2026:data:v1). */
export interface LegacyAppData {
  version: 1;
  dayTypes: Record<string, DayType>;
  checks: Record<string, Record<string, boolean>>;
  weeklyDone: Record<string, boolean>;
  tryouts: {
    id: string; title: string; evalType: EvalType; packageSlot: PackageSlot; date: string | null;
    twkScore: number | null; twkCorrect: number | null; tiuScore: number | null; tiuCorrect: number | null;
    tkpScore: number | null; totalScore: number | null; executionOrder?: string; remainingMinutes?: number; weakestNotes?: string;
  }[];
  drillings: {
    id: string; date: string; submateriIds: string[]; totalQuestions: number; correctCount: number;
    durationMinutes: number; notes?: string;
  }[];
  errors: ErrorLogEntry[];
  sleeps: { date: string; sleepTime: string; wakeTime: string }[];
}

export type LegacyResult =
  | { kind: 'none' }
  | { kind: 'ok'; data: LegacyAppData; raw: string }
  | { kind: 'invalid'; raw: string; reason: string };

export function isLegacyAppData(value: unknown): value is LegacyAppData {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    v.version === 1 &&
    typeof v.dayTypes === 'object' && v.dayTypes !== null &&
    typeof v.checks === 'object' && v.checks !== null &&
    typeof v.weeklyDone === 'object' && v.weeklyDone !== null &&
    Array.isArray(v.tryouts) && Array.isArray(v.drillings) && Array.isArray(v.errors) && Array.isArray(v.sleeps)
  );
}

export function readLegacy(storage: Pick<Storage, 'getItem'> | null, key: string): LegacyResult {
  if (!storage) return { kind: 'none' };
  let raw: string | null;
  try {
    raw = storage.getItem(key);
  } catch {
    return { kind: 'invalid', raw: '', reason: 'localStorage tidak dapat dibaca.' };
  }
  if (!raw) return { kind: 'none' };
  try {
    const parsed: unknown = JSON.parse(raw);
    return isLegacyAppData(parsed) ? { kind: 'ok', data: parsed, raw } : { kind: 'invalid', raw, reason: 'Format data lama tidak dikenali.' };
  } catch {
    return { kind: 'invalid', raw, reason: 'Data lama bukan JSON yang valid.' };
  }
}

export const INFERRED_IDS = new Set(ROADMAP.filter((t) => t.inferred).map((t) => t.id));

/** Tugas roadmap bawaan. ID tetap (mis. "w3-to2") agar penyemaian idempoten. */
export function seedTasks(nowIso: string, doneIds: Record<string, boolean> = {}): RoadmapTask[] {
  return ROADMAP.map((t) => ({
    id: t.id,
    week: t.week,
    title: t.title,
    category: t.category,
    note: t.note,
    done: !!doneIds[t.id],
    completedAt: doneIds[t.id] ? nowIso : null,
    origin: 'seed' as const,
    inferred: t.inferred ? true : undefined,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));
}

export function defaultSnapshot(nowIso: string): Snapshot {
  return { ...emptySnapshot(), tasks: seedTasks(nowIso), tryouts: [createBaselineTryout(nowIso)] };
}

export interface ConvertResult {
  snapshot: Snapshot;
  notes: string[];
}

export function convertLegacy(l: LegacyAppData, nowIso: string): ConvertResult {
  const notes: string[] = [];
  const snap = emptySnapshot();
  snap.dayPlans = Object.entries(l.dayTypes).map(([date, dayType]) => ({ date, dayType, updatedAt: nowIso }));
  snap.checklists = Object.entries(l.checks).map(([date, checks]) => ({ date, checks, updatedAt: nowIso }));
  snap.tasks = seedTasks(nowIso, l.weeklyDone);

  const source = (title: string, evalType: EvalType) => (/al\s*faiz/i.test(title) ? 'AL_FAIZ' : evalType === 'CAT_BKN' ? 'CAT_BKN' : 'LAINNYA') as TryoutRecord['source'];
  snap.tryouts = l.tryouts.map((t) => ({
    id: t.id === 'to-1-baseline' ? BASELINE_TRYOUT_ID : t.id,
    title: t.title,
    evalType: t.evalType,
    packageSlot: t.packageSlot,
    source: source(t.title, t.evalType),
    date: t.date,
    twkScore: t.twkScore, twkCorrect: t.twkCorrect,
    tiuScore: t.tiuScore, tiuCorrect: t.tiuCorrect,
    tkpScore: t.tkpScore,
    executionOrder: t.executionOrder,
    remainingMinutes: t.remainingMinutes,
    notes: t.weakestNotes,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));
  if (snap.tryouts.length === 0) snap.tryouts = [createBaselineTryout(nowIso)];

  let skipped = 0;
  for (const d of l.drillings) {
    const subs = d.submateriIds.map((id) => SUBMATERI.find((s) => s.id === id)).filter((s): s is NonNullable<typeof s> => !!s);
    if (subs.length === 0) { skipped++; continue; }
    const category: Category = subs[0].category;
    snap.drillings.push({
      id: d.id, date: d.date, category,
      submateriId: subs.length === 1 ? subs[0].id : null,
      totalQuestions: d.totalQuestions, correctCount: d.correctCount,
      wrongCount: Math.max(0, d.totalQuestions - d.correctCount), blankCount: 0,
      durationMinutes: d.durationMinutes, notes: d.notes, createdAt: nowIso, updatedAt: nowIso,
    });
  }
  if (skipped) notes.push(`${skipped} sesi drilling lama dilewati karena submateri tidak dikenal.`);

  snap.sleeps = l.sleeps.map((s) => ({ id: `legacy-sleep-${s.date}`, date: s.date, sleepTime: s.sleepTime, wakeTime: s.wakeTime, createdAt: nowIso, updatedAt: nowIso }));
  snap.errors = l.errors;
  return { snapshot: snap, notes };
}
