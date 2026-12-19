import { STORAGE_KEY } from '@/constants/config';
import { BASELINE_TRYOUT } from '@/constants/baseline';
import type { AppData } from '@/types';

/**
 * Lapisan penyimpanan. Fase 1 memakai localStorage di balik antarmuka ini.
 * Fase 2: ganti implementasi dengan Dexie (IndexedDB) + sinkronisasi Supabase
 * tanpa mengubah kode UI.
 */
export interface Repository {
  load(): { data: AppData; error: string | null };
  save(data: AppData): void;
}

export function createSeedData(): AppData {
  return {
    version: 1,
    dayTypes: {},
    checks: {},
    weeklyDone: {},
    tryouts: [BASELINE_TRYOUT],
    drillings: [],
    errors: [],
    sleeps: [],
  };
}

export function isAppData(value: unknown): value is AppData {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    v.version === 1 &&
    typeof v.dayTypes === 'object' && v.dayTypes !== null &&
    typeof v.checks === 'object' && v.checks !== null &&
    typeof v.weeklyDone === 'object' && v.weeklyDone !== null &&
    Array.isArray(v.tryouts) &&
    Array.isArray(v.drillings) &&
    Array.isArray(v.errors) &&
    Array.isArray(v.sleeps)
  );
}

export const localRepository: Repository = {
  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { data: createSeedData(), error: null };
      const parsed: unknown = JSON.parse(raw);
      if (!isAppData(parsed)) {
        return { data: createSeedData(), error: 'Format data tersimpan tidak dikenali. Data awal dimuat.' };
      }
      return { data: parsed, error: null };
    } catch {
      return { data: createSeedData(), error: 'Penyimpanan peramban tidak dapat dibaca. Data awal dimuat dan perubahan mungkin tidak tersimpan.' };
    }
  },
  save(data) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* penyimpanan penuh atau diblokir; UI tetap berjalan di memori */
    }
  },
};
