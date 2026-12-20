import type { Snapshot, TableName } from '@/types';
import { convertLegacy, defaultSnapshot, type LegacyResult } from './legacy';
import { countRows, keyOf, TABLES } from './schema';

export const SEED_META_KEY = 'seed:v1';

export interface InitReport {
  status: 'ready' | 'migrated' | 'fresh' | 'failed' | 'unavailable';
  message?: string;
  counts?: Record<string, number>;
  /** Data localStorage Fase 1 tidak pernah dihapus oleh aplikasi. */
  legacyRetained: boolean;
}

/** Operasi minimum yang dibutuhkan proses penyemaian/migrasi; diimplementasikan oleh Dexie dan memori. */
export interface BootstrapStore {
  getMeta(key: string): Promise<unknown>;
  setMeta(key: string, value: unknown): Promise<void>;
  keys(table: TableName): Promise<string[]>;
  /** Tambahkan hanya baris yang kuncinya belum ada (tidak menimpa data yang lebih baru). Atomik bila didukung. */
  addMissing(rows: Snapshot): Promise<void>;
}

export function filterMissing<K extends TableName>(table: K, rows: Snapshot[K], existing: Set<string>): Snapshot[K] {
  return rows.filter((r) => !existing.has(keyOf(table, r))) as Snapshot[K];
}

export function buildInitialSnapshot(legacy: LegacyResult, nowIso: string) {
  if (legacy.kind === 'ok') {
    const { snapshot, notes } = convertLegacy(legacy.data, nowIso);
    return { snapshot, source: 'localStorage-v1' as const, notes };
  }
  const notes = legacy.kind === 'invalid' ? [`${legacy.reason} Data lama tidak dimigrasi dan tetap tersimpan di localStorage.`] : [];
  return { snapshot: defaultSnapshot(nowIso), source: 'fresh' as const, notes };
}

/**
 * Penyemaian awal + migrasi satu kali dari localStorage Fase 1.
 * Idempoten (penanda meta + put-if-absent), tidak menghapus localStorage, dan memverifikasi hasil tulis sebelum menandai selesai.
 */
export async function bootstrap(store: BootstrapStore, legacy: LegacyResult, nowIso: string): Promise<InitReport> {
  const legacyRetained = legacy.kind !== 'none';
  try {
    if (await store.getMeta(SEED_META_KEY)) return { status: 'ready', legacyRetained };
    const { snapshot, source, notes } = buildInitialSnapshot(legacy, nowIso);
    await store.addMissing(snapshot);
    for (const t of TABLES) {
      const have = new Set(await store.keys(t));
      const missing = (snapshot[t] as unknown[]).filter((r) => !have.has(keyOf(t, r))).length;
      if (missing > 0) throw new Error(`Verifikasi gagal: ${missing} baris "${t}" tidak ditemukan setelah ditulis.`);
    }
    const counts = countRows(snapshot);
    await store.setMeta(SEED_META_KEY, { at: nowIso, source, counts });
    return {
      status: source === 'fresh' ? 'fresh' : 'migrated',
      counts,
      message: notes.join(' ') || undefined,
      legacyRetained,
    };
  } catch (e) {
    return { status: 'failed', message: e instanceof Error ? e.message : String(e), legacyRetained };
  }
}
