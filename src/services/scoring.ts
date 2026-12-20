import { SKD } from '@/constants/config';
import type { Category, TryoutRecord } from '@/types';

export type Verdict = 'lulus' | 'belum' | 'unknown';
export type ComponentStatus = 'kosong' | 'di-bawah-ambang' | 'di-atas-ambang' | 'capai-target';

export function componentScore(t: Pick<TryoutRecord, 'twkScore' | 'tiuScore' | 'tkpScore'>, c: Category): number | null {
  return c === 'TWK' ? t.twkScore : c === 'TIU' ? t.tiuScore : t.tkpScore;
}

export function passesComponent(score: number | null, c: Category): Verdict {
  if (score === null) return 'unknown';
  return score >= SKD.components[c].passingGrade ? 'lulus' : 'belum';
}

/** Status per komponen: kosong, di bawah ambang, di atas ambang, atau mencapai target aman. */
export function componentStatus(score: number | null, c: Category): ComponentStatus {
  if (score === null) return 'kosong';
  const cfg = SKD.components[c];
  if (score < cfg.passingGrade) return 'di-bawah-ambang';
  return score >= cfg.target ? 'capai-target' : 'di-atas-ambang';
}

/** Lulus ambang batas kebutuhan umum hanya bila ketiga komponen terisi dan masing-masing ≥ PG. */
export function verdict(t: Pick<TryoutRecord, 'twkScore' | 'tiuScore' | 'tkpScore'>): Verdict {
  const parts = (['TWK', 'TIU', 'TKP'] as Category[]).map((c) => passesComponent(componentScore(t, c), c));
  if (parts.includes('unknown')) return 'unknown';
  return parts.every((p) => p === 'lulus') ? 'lulus' : 'belum';
}

/** Total hanya dihitung bila ketiga komponen terisi. */
export function totalOf(t: Pick<TryoutRecord, 'twkScore' | 'tiuScore' | 'tkpScore'>): number | null {
  if (t.twkScore === null || t.tiuScore === null || t.tkpScore === null) return null;
  return t.twkScore + t.tiuScore + t.tkpScore;
}

/** Urutan kronologis: tanpa tanggal lebih dulu (baseline), lalu tanggal naik, lalu waktu input. */
export function sortTryouts(list: TryoutRecord[]): TryoutRecord[] {
  return [...list].sort((a, b) => {
    const da = a.date ?? '';
    const db = b.date ?? '';
    if (da !== db) return da < db ? -1 : 1;
    return a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0;
  });
}

/** Tryout lengkap (ketiga komponen terisi) paling akhir secara kronologis. */
export function latestFullTryout(list: TryoutRecord[]): TryoutRecord | null {
  const sorted = sortTryouts(list);
  for (let i = sorted.length - 1; i >= 0; i--) {
    if (totalOf(sorted[i]) !== null) return sorted[i];
  }
  return null;
}

export const percent = (value: number, max: number) => Math.max(0, Math.min(100, (value / max) * 100));

/** Sanity check konfigurasi terhadap Kepmen 674/2026; dipakai di halaman Pengaturan. */
export function validateConfig() {
  const c = SKD.components;
  const checks = [
    { label: 'Jumlah soal 30 + 35 + 45 = 110', ok: c.TWK.questions + c.TIU.questions + c.TKP.questions === SKD.totalQuestions },
    { label: 'Nilai maksimum 150 + 175 + 225 = 550', ok: c.TWK.max + c.TIU.max + c.TKP.max === SKD.maxTotal },
    { label: 'Maksimum = soal × 5 (TWK, TIU)', ok: c.TWK.max === c.TWK.questions * 5 && c.TIU.max === c.TIU.questions * 5 },
    { label: 'Maksimum TKP = 45 soal × 5', ok: c.TKP.max === c.TKP.questions * 5 },
    { label: 'Total PG 65 + 80 + 166 = 311', ok: c.TWK.passingGrade + c.TIU.passingGrade + c.TKP.passingGrade === SKD.passingGradeTotal },
    { label: 'Total target 105 + 145 + 200 = 450', ok: c.TWK.target + c.TIU.target + c.TKP.target === SKD.safeTargetTotal },
    { label: 'Total milestone 95 + 130 + 200 = 425', ok: SKD.milestone.TWK + SKD.milestone.TIU + SKD.milestone.TKP === SKD.milestoneTotal },
  ];
  return checks;
}
