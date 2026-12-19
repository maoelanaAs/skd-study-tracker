import { SKD } from '@/constants/config';
import type { Category, TryoutRecord } from '@/types';

export type Verdict = 'lulus' | 'belum' | 'unknown';

export function componentScore(t: TryoutRecord, c: Category): number | null {
  return c === 'TWK' ? t.twkScore : c === 'TIU' ? t.tiuScore : t.tkpScore;
}

export function passesComponent(score: number | null, c: Category): Verdict {
  if (score === null) return 'unknown';
  return score >= SKD.components[c].passingGrade ? 'lulus' : 'belum';
}

/** Lulus ambang batas kebutuhan umum bila ketiga komponen ≥ PG. */
export function verdict(t: TryoutRecord): Verdict {
  const parts = (['TWK', 'TIU', 'TKP'] as Category[]).map((c) => passesComponent(componentScore(t, c), c));
  if (parts.includes('unknown')) return 'unknown';
  return parts.every((p) => p === 'lulus') ? 'lulus' : 'belum';
}

export function totalOf(t: TryoutRecord): number | null {
  if (t.totalScore !== null) return t.totalScore;
  if (t.twkScore === null || t.tiuScore === null || t.tkpScore === null) return null;
  return t.twkScore + t.tiuScore + t.tkpScore;
}

/** Tryout lengkap (ketiga komponen terisi) terakhir; urutan array = urutan input. */
export function latestFullTryout(list: TryoutRecord[]): TryoutRecord | null {
  for (let i = list.length - 1; i >= 0; i--) {
    if (totalOf(list[i]) !== null) return list[i];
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
