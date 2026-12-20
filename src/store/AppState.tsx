import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { defaultSnapshot } from '@/services/legacy';
import { buildBackup } from '@/services/backup';
import { nowIso, newId } from '@/services/ids';
import { openRepository, type InitReport, type Repository } from '@/services/repository';
import { MemoryRepository } from '@/services/repository/memoryRepository';
import { todayKey } from '@/services/dates';
import { swapDayTypes } from '@/services/planner';
import { validateDrilling, type DrillingInput, type FieldErrors } from '@/services/drilling';
import { validateTryout, type TryoutInput } from '@/services/tryout';
import { validateSleep } from '@/services/sleep';
import type { AppData, DayType, DrillingSession, RoadmapTask, Snapshot, SleepLog, TryoutRecord, WeeklyCategory } from '@/types';

export type ActionResult = { ok: true } | { ok: false; errors: FieldErrors };

export interface TaskInput { title: string; week: number; category: WeeklyCategory; note?: string }
export interface SleepInput { date: string; sleepTime: string; wakeTime: string; notes?: string }

interface AppStateValue {
  status: 'loading' | 'ready';
  data: AppData;
  report: InitReport;
  storageKind: 'dexie' | 'memory';
  writeError: string | null;
  setDayType: (dateKey: string, type: DayType) => void;
  swapDays: (a: Date, b: Date) => boolean;
  toggleCheck: (dateKey: string, itemId: string) => void;
  saveTask: (input: TaskInput, id?: string) => ActionResult;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  saveDrilling: (input: DrillingInput, id?: string) => ActionResult;
  deleteDrilling: (id: string) => void;
  saveTryout: (input: TryoutInput, id?: string) => ActionResult;
  deleteTryout: (id: string) => void;
  saveSleep: (input: SleepInput, id?: string) => ActionResult;
  deleteSleep: (id: string) => void;
  exportBackup: () => string;
  applySnapshot: (s: Snapshot) => Promise<void>;
  resetAll: () => Promise<void>;
  retryStorage: () => Promise<void>;
}

const Ctx = createContext<AppStateValue | null>(null);

export const snapshotToData = (s: Snapshot): AppData => ({
  dayPlans: Object.fromEntries(s.dayPlans.map((r) => [r.date, r.dayType])),
  checklists: Object.fromEntries(s.checklists.map((r) => [r.date, r])),
  tasks: s.tasks, drillings: s.drillings, tryouts: s.tryouts, sleeps: s.sleeps, errors: s.errors,
});

export const dataToSnapshot = (d: AppData, planTimes: Record<string, string> = {}): Snapshot => ({
  dayPlans: Object.entries(d.dayPlans).map(([date, dayType]) => ({ date, dayType, updatedAt: planTimes[date] ?? nowIso() })),
  checklists: Object.values(d.checklists),
  tasks: d.tasks, drillings: d.drillings, tryouts: d.tryouts, sleeps: d.sleeps, errors: d.errors,
});

const EMPTY: AppData = { dayPlans: {}, checklists: {}, tasks: [], drillings: [], tryouts: [], sleeps: [], errors: [] };
const trimOrUndef = (s?: string) => (s && s.trim() ? s.trim() : undefined);

let bootPromise: Promise<{ repo: Repository; report: InitReport }> | null = null;
const boot = () => (bootPromise ??= openRepository());

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<'loading' | 'ready'>('loading');
  const [data, setData] = useState<AppData>(EMPTY);
  const [report, setReport] = useState<InitReport>({ status: 'ready', legacyRetained: false });
  const [storageKind, setStorageKind] = useState<'dexie' | 'memory'>('dexie');
  const [writeError, setWriteError] = useState<string | null>(null);
  const dataRef = useRef<AppData>(EMPTY);
  const repoRef = useRef<Repository | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const planTimes = useRef<Record<string, string>>({});

  const commit = useCallback((next: AppData) => {
    dataRef.current = next;
    setData(next);
  }, []);

  const persist = useCallback((fn: (repo: Repository) => Promise<void>) => {
    queue.current = queue.current.then(async () => {
      try {
        await fn(repoRef.current!);
        setWriteError(null);
      } catch {
        setWriteError('Perubahan terakhir gagal disimpan ke penyimpanan lokal. Ekspor cadangan dari Pengaturan untuk berjaga-jaga.');
      }
    });
  }, []);

  const load = useCallback(async () => {
    try {
      const { repo, report: r } = await boot();
      repoRef.current = repo;
      commit(snapshotToData(await repo.loadAll()));
      setReport(r);
      setStorageKind(repo.kind);
    } catch (e) {
      repoRef.current = new MemoryRepository(defaultSnapshot(nowIso()));
      commit(snapshotToData(defaultSnapshot(nowIso())));
      setReport({ status: 'failed', message: e instanceof Error ? e.message : String(e), legacyRetained: false });
      setStorageKind('memory');
    }
    setStatus('ready');
  }, [commit]);

  useEffect(() => { void load(); }, [load]);

  const upsert = useCallback(<K extends 'tasks' | 'drillings' | 'tryouts' | 'sleeps'>(table: K, row: AppData[K][number]) => {
    const cur = dataRef.current;
    const list = cur[table] as { id: string }[];
    const exists = list.some((r) => r.id === (row as { id: string }).id);
    const next = exists ? list.map((r) => (r.id === (row as { id: string }).id ? row : r)) : [...list, row];
    commit({ ...cur, [table]: next } as AppData);
    persist((repo) => repo.put(table, row as never));
  }, [commit, persist]);

  const removeRow = useCallback((table: 'tasks' | 'drillings' | 'tryouts' | 'sleeps', id: string) => {
    const cur = dataRef.current;
    commit({ ...cur, [table]: (cur[table] as { id: string }[]).filter((r) => r.id !== id) } as AppData);
    persist((repo) => repo.remove(table, id));
  }, [commit, persist]);

  const setDayType = useCallback((date: string, dayType: DayType) => {
    const updatedAt = nowIso();
    planTimes.current[date] = updatedAt;
    commit({ ...dataRef.current, dayPlans: { ...dataRef.current.dayPlans, [date]: dayType } });
    persist((repo) => repo.put('dayPlans', { date, dayType, updatedAt }));
  }, [commit, persist]);

  const swapDays = useCallback((a: Date, b: Date) => {
    const result = swapDayTypes(dataRef.current, a, b);
    if (!result) return false;
    const updatedAt = nowIso();
    commit({ ...dataRef.current, dayPlans: { ...dataRef.current.dayPlans, ...result } });
    for (const [date, dayType] of Object.entries(result)) {
      planTimes.current[date] = updatedAt;
      persist((repo) => repo.put('dayPlans', { date, dayType, updatedAt }));
    }
    return true;
  }, [commit, persist]);

  const toggleCheck = useCallback((date: string, itemId: string) => {
    const cur = dataRef.current;
    const day = cur.checklists[date] ?? { date, checks: {}, updatedAt: '' };
    const row = { date, checks: { ...day.checks, [itemId]: !day.checks[itemId] }, updatedAt: nowIso() };
    commit({ ...cur, checklists: { ...cur.checklists, [date]: row } });
    persist((repo) => repo.put('checklists', row));
  }, [commit, persist]);

  const saveTask = useCallback((input: TaskInput, id?: string): ActionResult => {
    const errors: FieldErrors = {};
    const title = input.title.trim();
    if (!title) errors.title = 'Judul tugas wajib diisi.';
    else if (title.length > 120) errors.title = 'Judul maksimal 120 karakter.';
    if (!Number.isInteger(input.week) || input.week < 0 || input.week > 6) errors.week = 'Pilih pekan 0–6.';
    if (Object.keys(errors).length) return { ok: false, errors };
    const now = nowIso();
    const old = id ? dataRef.current.tasks.find((t) => t.id === id) : undefined;
    const row: RoadmapTask = old
      ? { ...old, title, week: input.week, category: input.category, note: trimOrUndef(input.note), updatedAt: now }
      : { id: newId(), title, week: input.week, category: input.category, note: trimOrUndef(input.note), done: false, completedAt: null, origin: 'custom', createdAt: now, updatedAt: now };
    upsert('tasks', row);
    return { ok: true };
  }, [upsert]);

  const toggleTask = useCallback((id: string) => {
    const t = dataRef.current.tasks.find((x) => x.id === id);
    if (!t) return;
    const now = nowIso();
    upsert('tasks', { ...t, done: !t.done, completedAt: t.done ? null : now, updatedAt: now });
  }, [upsert]);

  const saveDrilling = useCallback((input: DrillingInput, id?: string): ActionResult => {
    const errors = validateDrilling(input, todayKey());
    if (Object.keys(errors).length) return { ok: false, errors };
    const now = nowIso();
    const old = id ? dataRef.current.drillings.find((d) => d.id === id) : undefined;
    const row: DrillingSession = { ...input, notes: trimOrUndef(input.notes), id: old?.id ?? newId(), createdAt: old?.createdAt ?? now, updatedAt: now };
    upsert('drillings', row);
    return { ok: true };
  }, [upsert]);

  const saveTryout = useCallback((input: TryoutInput, id?: string): ActionResult => {
    const errors = validateTryout(input, todayKey());
    if (Object.keys(errors).length) return { ok: false, errors };
    const now = nowIso();
    const old = id ? dataRef.current.tryouts.find((t) => t.id === id) : undefined;
    const row: TryoutRecord = { ...old, ...input, title: input.title.trim(), notes: trimOrUndef(input.notes), id: old?.id ?? newId(), createdAt: old?.createdAt ?? now, updatedAt: now };
    upsert('tryouts', row);
    return { ok: true };
  }, [upsert]);

  const saveSleep = useCallback((input: SleepInput, id?: string): ActionResult => {
    const errors = validateSleep(input, todayKey(), dataRef.current.sleeps, id ?? null);
    if (Object.keys(errors).length) return { ok: false, errors };
    const now = nowIso();
    const old = id ? dataRef.current.sleeps.find((s) => s.id === id) : undefined;
    const row: SleepLog = { ...input, notes: trimOrUndef(input.notes), id: old?.id ?? newId(), createdAt: old?.createdAt ?? now, updatedAt: now };
    upsert('sleeps', row);
    return { ok: true };
  }, [upsert]);

  const deleteTask = useCallback((id: string) => removeRow('tasks', id), [removeRow]);
  const deleteDrilling = useCallback((id: string) => removeRow('drillings', id), [removeRow]);
  const deleteTryout = useCallback((id: string) => removeRow('tryouts', id), [removeRow]);
  const deleteSleep = useCallback((id: string) => removeRow('sleeps', id), [removeRow]);

  const exportBackup = useCallback(() => JSON.stringify(buildBackup(dataToSnapshot(dataRef.current, planTimes.current), nowIso()), null, 2), []);

  const applySnapshot = useCallback(async (s: Snapshot) => {
    await queue.current;
    await repoRef.current!.replaceAll(s);
    commit(snapshotToData(s));
  }, [commit]);

  const resetAll = useCallback(async () => {
    planTimes.current = {};
    await applySnapshot(defaultSnapshot(nowIso()));
  }, [applySnapshot]);

  const retryStorage = useCallback(async () => {
    bootPromise = null;
    setStatus('loading');
    await load();
  }, [load]);

  const value = useMemo<AppStateValue>(() => ({
    status, data, report, storageKind, writeError,
    setDayType, swapDays, toggleCheck, saveTask, toggleTask, deleteTask, saveDrilling, deleteDrilling,
    saveTryout, deleteTryout, saveSleep, deleteSleep, exportBackup, applySnapshot, resetAll, retryStorage,
  }), [status, data, report, storageKind, writeError, setDayType, swapDays, toggleCheck, saveTask, toggleTask, deleteTask, saveDrilling, deleteDrilling, saveTryout, deleteTryout, saveSleep, deleteSleep, exportBackup, applySnapshot, resetAll, retryStorage]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppState() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppState harus dipakai di dalam AppStateProvider');
  return v;
}

