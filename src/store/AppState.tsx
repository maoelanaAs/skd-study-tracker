import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { localRepository, createSeedData, isAppData } from '@/services/storage';
import type { AppData, DayType } from '@/types';

interface AppStateValue {
  data: AppData;
  loadError: string | null;
  setDayType: (dateKey: string, type: DayType) => void;
  toggleCheck: (dateKey: string, itemId: string) => void;
  toggleWeekly: (taskId: string) => void;
  exportJson: () => string;
  importJson: (text: string) => { ok: boolean; message: string };
  resetAll: () => void;
}

const Ctx = createContext<AppStateValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const initial = useRef(localRepository.load());
  const [data, setData] = useState<AppData>(initial.current.data);
  const [loadError, setLoadError] = useState<string | null>(initial.current.error);

  useEffect(() => {
    localRepository.save(data);
  }, [data]);

  const setDayType = useCallback((dateKey: string, type: DayType) => {
    setData((d) => ({ ...d, dayTypes: { ...d.dayTypes, [dateKey]: type } }));
  }, []);

  const toggleCheck = useCallback((dateKey: string, itemId: string) => {
    setData((d) => {
      const day = d.checks[dateKey] ?? {};
      return { ...d, checks: { ...d.checks, [dateKey]: { ...day, [itemId]: !day[itemId] } } };
    });
  }, []);

  const toggleWeekly = useCallback((taskId: string) => {
    setData((d) => ({ ...d, weeklyDone: { ...d.weeklyDone, [taskId]: !d.weeklyDone[taskId] } }));
  }, []);

  const exportJson = useCallback(() => JSON.stringify(data, null, 2), [data]);

  const importJson = useCallback((text: string) => {
    try {
      const parsed: unknown = JSON.parse(text);
      if (!isAppData(parsed)) return { ok: false, message: 'Berkas bukan cadangan SKD Tracker versi 1.' };
      setData(parsed);
      setLoadError(null);
      return { ok: true, message: 'Cadangan berhasil dipulihkan.' };
    } catch {
      return { ok: false, message: 'Berkas tidak dapat dibaca sebagai JSON.' };
    }
  }, []);

  const resetAll = useCallback(() => {
    setData(createSeedData());
    setLoadError(null);
  }, []);

  const value = useMemo(
    () => ({ data, loadError, setDayType, toggleCheck, toggleWeekly, exportJson, importJson, resetAll }),
    [data, loadError, setDayType, toggleCheck, toggleWeekly, exportJson, importJson, resetAll],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppState() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppState harus dipakai di dalam AppStateProvider');
  return v;
}
