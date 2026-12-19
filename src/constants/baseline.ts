import type { TryoutRecord } from '@/types';

/** Baseline TO #1 (Al Faiz) dari SKPL §2.2. Tanggal tidak disebutkan sehingga dibiarkan kosong. */
export const BASELINE_TRYOUT: TryoutRecord = {
  id: 'to-1-baseline',
  title: 'TO #1 Al Faiz',
  evalType: 'TO_FULL',
  packageSlot: 'TO_1',
  date: null,
  twkScore: 75,
  twkCorrect: 15,
  tiuScore: 110,
  tiuCorrect: 22,
  tkpScore: 204,
  totalScore: 389,
  remainingMinutes: 20,
  weakestNotes: 'TWK kurang fokus di akhir.',
};

export interface PlannedEvaluation {
  slot: 'SIM_M1' | 'TO_1_REPEAT' | 'TO_2' | 'SIM_M4' | 'TO_3';
  title: string;
  week: number;
  kind: 'Tryout penuh' | 'Simulasi mandiri';
}

/** Slot evaluasi terjadwal — SKPL FR-06. */
export const PLANNED_EVALUATIONS: PlannedEvaluation[] = [
  { slot: 'SIM_M1', title: 'Simulasi M1', week: 1, kind: 'Simulasi mandiri' },
  { slot: 'TO_1_REPEAT', title: 'Ulang TO #1', week: 2, kind: 'Tryout penuh' },
  { slot: 'TO_2', title: 'TO #2', week: 3, kind: 'Tryout penuh' },
  { slot: 'SIM_M4', title: 'Simulasi M4', week: 4, kind: 'Simulasi mandiri' },
  { slot: 'TO_3', title: 'TO #3', week: 5, kind: 'Tryout penuh' },
];
