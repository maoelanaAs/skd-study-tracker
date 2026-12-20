import type { Snapshot, TableName } from '@/types';
import { filterMissing, type BootstrapStore } from '../bootstrap';
import { emptySnapshot, keyOf, KEY_FIELD, TABLES } from '../schema';
import type { Repository } from './types';

/** Implementasi dalam memori: dipakai untuk uji dan sebagai cadangan bila IndexedDB tidak tersedia. */
export class MemoryRepository implements Repository, BootstrapStore {
  readonly kind = 'memory' as const;
  private tables = new Map<TableName, Map<string, unknown>>();
  private meta = new Map<string, unknown>();

  constructor(initial: Snapshot = emptySnapshot()) {
    for (const t of TABLES) this.tables.set(t, new Map((initial[t] as unknown[]).map((r) => [keyOf(t, r), structuredCloneSafe(r)])));
  }

  async loadAll(): Promise<Snapshot> {
    const out = emptySnapshot();
    for (const t of TABLES) (out[t] as unknown[]) = [...this.tables.get(t)!.values()].map(structuredCloneSafe);
    return out;
  }
  async put<K extends TableName>(table: K, row: Snapshot[K][number]) {
    this.tables.get(table)!.set(keyOf(table, row), structuredCloneSafe(row));
  }
  async remove(table: TableName, key: string) {
    this.tables.get(table)!.delete(key);
  }
  async replaceAll(s: Snapshot) {
    for (const t of TABLES) this.tables.set(t, new Map((s[t] as unknown[]).map((r) => [keyOf(t, r), structuredCloneSafe(r)])));
  }

  // BootstrapStore
  async getMeta(key: string) { return this.meta.get(key); }
  async setMeta(key: string, value: unknown) { this.meta.set(key, value); }
  async keys(table: TableName) { return [...this.tables.get(table)!.keys()]; }
  async addMissing(rows: Snapshot) {
    for (const t of TABLES) {
      const existing = new Set(this.tables.get(t)!.keys());
      for (const r of filterMissing(t, rows[t] as never, existing) as unknown[]) this.tables.get(t)!.set(String((r as Record<string, unknown>)[KEY_FIELD[t]]), structuredCloneSafe(r));
    }
  }
}

const structuredCloneSafe = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
