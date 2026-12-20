import Dexie from 'dexie';
import type { Snapshot, TableName } from '@/types';
import { filterMissing, type BootstrapStore } from '../bootstrap';
import { emptySnapshot, keyOf, TABLES } from '../schema';
import type { Repository } from './types';

export const DB_NAME = 'skd2026';
/** Nama tabel IndexedDB untuk tiap tabel logis. */
const DB_TABLE: Record<TableName, string> = {
  dayPlans: 'dayPlans',
  checklists: 'checklists',
  tasks: 'tasks',
  drillings: 'drillings',
  tryouts: 'tryouts',
  sleeps: 'sleeps',
  errors: 'errorLogs',
};

interface MetaRow { key: string; value: unknown }

/**
 * Pembungkus transaksi dengan tipe sempit. Overload generik Dexie.transaction() memicu
 * "Type instantiation is excessively deep" (TS2589) bila diberi array tabel hasil map().
 */
type RwTransaction = (mode: 'rw', tables: unknown[], scope: () => Promise<void>) => Promise<void>;

/**
 * Skema Dexie versi 1. Untuk perubahan skema berikutnya, tambahkan this.version(2).stores({...}) dan jangan ubah versi 1.
 * Indeks hanya untuk kolom yang dipakai query/filter; kunci utama di posisi pertama.
 */
export class SkdDatabase extends Dexie {
  constructor(name = DB_NAME) {
    super(name);
    this.version(1).stores({
      meta: 'key',
      dayPlans: 'date',
      checklists: 'date',
      tasks: 'id, week, done',
      drillings: 'id, date, category, submateriId',
      tryouts: 'id, date, packageSlot',
      sleeps: 'id, &date',
      errorLogs: 'id, category',
    });
  }
}

export class DexieRepository implements Repository, BootstrapStore {
  readonly kind = 'dexie' as const;
  readonly db: SkdDatabase;

  constructor(db: SkdDatabase = new SkdDatabase()) {
    this.db = db;
  }

  open() {
    return this.db.open();
  }

  /** Transaksi baca-tulis atas seluruh tabel data. */
  private rw(scope: () => Promise<void>): Promise<void> {
    const tx = (this.db as unknown as { transaction: RwTransaction }).transaction;
    return tx.call(this.db, 'rw', TABLES.map((t) => this.db.table(DB_TABLE[t])), scope);
  }

  async loadAll(): Promise<Snapshot> {
    const out = emptySnapshot();
    const rows = await Promise.all(TABLES.map((t) => this.db.table(DB_TABLE[t]).toArray()));
    TABLES.forEach((t, i) => ((out[t] as unknown[]) = rows[i]));
    return out;
  }

  async put<K extends TableName>(table: K, row: Snapshot[K][number]) {
    await this.db.table(DB_TABLE[table]).put(row);
  }

  async remove(table: TableName, key: string) {
    await this.db.table(DB_TABLE[table]).delete(key);
  }

  async replaceAll(s: Snapshot) {
    await this.rw(async () => {
      for (const t of TABLES) {
        const table = this.db.table(DB_TABLE[t]);
        await table.clear();
        await table.bulkPut(s[t] as unknown[]);
      }
    });
  }

  // BootstrapStore
  async getMeta(key: string) {
    const row = (await this.db.table('meta').get(key)) as MetaRow | undefined;
    return row?.value;
  }
  async setMeta(key: string, value: unknown) {
    await this.db.table('meta').put({ key, value } satisfies MetaRow);
  }
  async keys(table: TableName) {
    return (await this.db.table(DB_TABLE[table]).toCollection().primaryKeys()).map(String);
  }
  async addMissing(rows: Snapshot) {
    await this.rw(async () => {
      for (const t of TABLES) {
        const table = this.db.table(DB_TABLE[t]);
        const existing = new Set((await table.toCollection().primaryKeys()).map(String));
        const missing = filterMissing(t, rows[t] as never, existing) as unknown[];
        if (missing.length) await table.bulkAdd(missing);
      }
    });
  }
}

export { keyOf };
