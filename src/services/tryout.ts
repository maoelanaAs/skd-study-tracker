import { ALFAIZ_PACKAGES } from '@/constants/baseline';
import { SKD } from '@/constants/config';
import type { Category, EvalType, PackageSlot, TryoutRecord, TryoutSource } from '@/types';
import type { FieldErrors } from './drilling';

export interface TryoutInput {
  title: string;
  evalType: EvalType;
  packageSlot: PackageSlot;
  source: TryoutSource;
  date: string | null;
  twkScore: number | null;
  tiuScore: number | null;
  tkpScore: number | null;
  notes?: string;
}

export function validateTryout(i: TryoutInput, today: string): FieldErrors {
  const e: FieldErrors = {};
  if (!i.title.trim()) e.title = 'Nama tryout wajib diisi.';
  else if (i.title.trim().length > 80) e.title = 'Nama maksimal 80 karakter.';
  if (i.date !== null) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(i.date)) e.date = 'Format tanggal tidak valid.';
    else if (i.date > today) e.date = 'Tanggal tidak boleh di masa depan.';
  }
  const fields: [keyof TryoutInput, Category][] = [['twkScore', 'TWK'], ['tiuScore', 'TIU'], ['tkpScore', 'TKP']];
  let filled = 0;
  for (const [k, c] of fields) {
    const v = i[k] as number | null;
    if (v === null) continue;
    filled++;
    const max = SKD.components[c].max;
    if (typeof v !== 'number' || !Number.isFinite(v) || !Number.isInteger(v)) e[k] = `Skor ${c} harus bilangan bulat.`;
    else if (v < 0) e[k] = `Skor ${c} tidak boleh kurang dari 0.`;
    else if (v > max) e[k] = `Skor ${c} tidak boleh lebih dari ${max}.`;
  }
  if (filled === 0) e.twkScore = 'Isi minimal satu skor komponen.';
  if (i.evalType !== 'SIMULASI_MANDIRI' && filled > 0 && filled < 3 && !e.twkScore) {
    // Tryout penuh seharusnya memiliki tiga komponen; hanya simulasi mandiri yang boleh melewati TKP (SKPL FR-06).
    e.tkpScore = e.tkpScore ?? 'Tryout penuh perlu ketiga skor. Pilih jenis "Simulasi Mandiri" bila TKP dilewati.';
  }
  return e;
}

export type PackageStatus = 'terkunci' | 'siap' | 'terpakai';

export interface PackageRow {
  slot: 'TO_1' | 'TO_2' | 'TO_3';
  title: string;
  status: PackageStatus;
  detail: string;
}

/** Kuota Al Faiz: TO #1 sudah terpakai (+ jumlah pengulangan), TO #2/#3 terkunci sampai pekan jadwalnya. */
export function packageQuota(tryouts: TryoutRecord[], currentWeek: number): PackageRow[] {
  return ALFAIZ_PACKAGES.map((p) => {
    const used = tryouts.some((t) => t.packageSlot === p.slot);
    if (p.slot === 'TO_1') {
      const repeats = tryouts.filter((t) => t.packageSlot === 'TO_1_REPEAT').length;
      return {
        slot: p.slot,
        title: p.title,
        status: used ? 'terpakai' : 'siap',
        detail: used ? (repeats > 0 ? `Sudah dikerjakan, diulang ${repeats}×` : 'Sudah dikerjakan, belum diulang') : 'Siap dipakai',
      };
    }
    if (used) return { slot: p.slot, title: p.title, status: 'terpakai', detail: 'Sudah dipakai' };
    if (currentWeek >= p.unlockWeek) return { slot: p.slot, title: p.title, status: 'siap', detail: 'Siap dipakai' };
    return { slot: p.slot, title: p.title, status: 'terkunci', detail: `Terkunci sampai Minggu ${p.unlockWeek}` };
  });
}

/** Filter periode inklusif. Record tanpa tanggal (mis. baseline TO #1) selalu ikut ditampilkan. */
export function filterTryouts(list: TryoutRecord[], from: string, to: string): TryoutRecord[] {
  return list.filter((t) => t.date === null || ((!from || t.date >= from) && (!to || t.date <= to)));
}
