import type { Snapshot, TableName } from '@/types';

/** Nama kolom kunci utama tiap tabel. */
export const KEY_FIELD: Record<TableName, 'date' | 'id'> = {
  dayPlans: 'date',
  checklists: 'date',
  tasks: 'id',
  drillings: 'id',
  tryouts: 'id',
  sleeps: 'id',
  errors: 'id',
};

export const TABLES = Object.keys(KEY_FIELD) as TableName[];

export const keyOf = (table: TableName, row: unknown): string => String((row as Record<string, unknown>)[KEY_FIELD[table]]);

export const emptySnapshot = (): Snapshot => ({
  dayPlans: [], checklists: [], tasks: [], drillings: [], tryouts: [], sleeps: [], errors: [],
});

export const countRows = (s: Snapshot): Record<string, number> =>
  Object.fromEntries(TABLES.map((t) => [t, s[t].length]));
