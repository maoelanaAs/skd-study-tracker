import type { Snapshot, TableName } from '@/types';

/**
 * Kontrak penyimpanan. UI hanya bergantung pada antarmuka ini.
 * Fase berikutnya dapat menambah implementasi (mis. Dexie + Supabase) tanpa mengubah UI.
 */
export interface Repository {
  readonly kind: 'dexie' | 'memory';
  loadAll(): Promise<Snapshot>;
  put<K extends TableName>(table: K, row: Snapshot[K][number]): Promise<void>;
  remove(table: TableName, key: string): Promise<void>;
  /** Ganti seluruh isi tabel data (impor/reset). Tabel meta tidak disentuh. */
  replaceAll(snapshot: Snapshot): Promise<void>;
}
