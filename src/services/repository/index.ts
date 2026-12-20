import { STORAGE_KEY } from '@/constants/config';
import { nowIso } from '../ids';
import { bootstrap, buildInitialSnapshot, type InitReport } from '../bootstrap';
import { readLegacy } from '../legacy';
import { DexieRepository } from './dexieRepository';
import { MemoryRepository } from './memoryRepository';
import type { Repository } from './types';

export type { Repository } from './types';
export type { InitReport } from '../bootstrap';

function legacyStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/**
 * Membuka penyimpanan utama (Dexie/IndexedDB) dan menjalankan migrasi/penyemaian.
 * Bila IndexedDB tidak tersedia atau migrasi gagal, aplikasi memakai repositori memori yang disemai dari data lama,
 * dengan laporan status agar UI menampilkan peringatan (localStorage lama tidak diubah).
 */
export async function openRepository(): Promise<{ repo: Repository; report: InitReport }> {
  const legacy = readLegacy(legacyStorage(), STORAGE_KEY);
  const fallback = (report: InitReport) => ({
    repo: new MemoryRepository(buildInitialSnapshot(legacy, nowIso()).snapshot) as Repository,
    report,
  });

  if (typeof indexedDB === 'undefined') {
    return fallback({ status: 'unavailable', message: 'IndexedDB tidak tersedia di peramban ini. Data hanya tersimpan selama halaman terbuka.', legacyRetained: legacy.kind !== 'none' });
  }
  try {
    const dexie = new DexieRepository();
    await dexie.open();
    const report = await bootstrap(dexie, legacy, nowIso());
    if (report.status === 'failed') return fallback(report);
    return { repo: dexie, report };
  } catch (e) {
    return fallback({ status: 'failed', message: e instanceof Error ? e.message : String(e), legacyRetained: legacy.kind !== 'none' });
  }
}
