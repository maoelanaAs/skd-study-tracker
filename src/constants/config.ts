import type { Category } from '@/types';

/** Sumber angka: Kepmen PANRB 674/2026 (Lampiran I.F & Lampiran II.B) dan SKPL v1.0. */
export const SKD = {
  durationMinutes: 100,
  totalQuestions: 110,
  maxTotal: 550,
  components: {
    TWK: { questions: 30, max: 150, passingGrade: 65, target: 105 },
    TIU: { questions: 35, max: 175, passingGrade: 80, target: 145 },
    TKP: { questions: 45, max: 225, passingGrade: 166, target: 200 },
  } as Record<Category, { questions: number; max: number; passingGrade: number; target: number }>,
  /** Total PG = 65 + 80 + 166 */
  passingGradeTotal: 311,
  safeTargetTotal: 450,
  milestoneTotal: 425,
  milestone: { TWK: 95, TIU: 130, TKP: 200 } as Record<Category, number>,
};

export const PROGRAM = {
  /** Hari pertama Minggu 1 (Senin). */
  start: '2026-12-21',
  /** Akhir Minggu 6. */
  end: '2027-02-01',
  /** Awal periode SKD. */
  examStart: '2027-02-02',
  examEnd: '2027-02-21',
  target: 'BPK — Kebutuhan Umum',
};

export const CATEGORY_LABEL: Record<Category, string> = {
  TWK: 'Wawasan Kebangsaan',
  TIU: 'Intelegensia Umum',
  TKP: 'Karakteristik Pribadi',
};

export const STORAGE_KEY = 'skd2026:data:v1';
