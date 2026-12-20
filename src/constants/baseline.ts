import type { PackageSlot, TryoutRecord } from '@/types';

/** ID tetap (UUID) agar penyemaian bersifat idempoten. */
export const BASELINE_TRYOUT_ID = '7c1e0f3a-5b7e-4f0a-9a52-0d3b6a1f0001';

/** Baseline TO #1 (Al Faiz) dari SKPL §2.2. Tanggal tidak disebutkan sehingga dibiarkan kosong. Total = 75 + 110 + 204 = 389. */
export function createBaselineTryout(nowIso: string): TryoutRecord {
  return {
    id: BASELINE_TRYOUT_ID,
    title: 'TO #1 Al Faiz',
    evalType: 'TO_FULL',
    packageSlot: 'TO_1',
    source: 'AL_FAIZ',
    date: null,
    twkScore: 75,
    twkCorrect: 15,
    tiuScore: 110,
    tiuCorrect: 22,
    tkpScore: 204,
    remainingMinutes: 20,
    notes: 'TWK kurang fokus di akhir.',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export interface PlannedEvaluation {
  slot: 'SIM_M1' | 'TO_1_REPEAT' | 'TO_2' | 'SIM_M4' | 'TO_3';
  title: string;
  week: number;
  kind: 'Tryout penuh' | 'Simulasi mandiri';
}

/** Slot evaluasi terjadwal — SKPL FR-06. TO #2 = Minggu 3 dan TO #3 = Minggu 5 eksplisit; sisanya inferensi urutan. */
export const PLANNED_EVALUATIONS: PlannedEvaluation[] = [
  { slot: 'SIM_M1', title: 'Simulasi M1', week: 1, kind: 'Simulasi mandiri' },
  { slot: 'TO_1_REPEAT', title: 'Ulang TO #1', week: 2, kind: 'Tryout penuh' },
  { slot: 'TO_2', title: 'TO #2', week: 3, kind: 'Tryout penuh' },
  { slot: 'SIM_M4', title: 'Simulasi M4', week: 4, kind: 'Simulasi mandiri' },
  { slot: 'TO_3', title: 'TO #3', week: 5, kind: 'Tryout penuh' },
];

export const PACKAGE_SLOT_LABEL: Record<PackageSlot, string> = {
  TO_1: 'TO #1',
  TO_1_REPEAT: 'Ulang TO #1',
  TO_2: 'TO #2',
  TO_3: 'TO #3',
  SIM_M1: 'Simulasi M1',
  SIM_M4: 'Simulasi M4',
  OTHER: 'Lainnya',
};

/** Kuota Al Faiz (SKPL §2.2/FR-06): 3 paket; TO #2 dibuka Minggu 3, TO #3 Minggu 5. */
export const ALFAIZ_PACKAGES: { slot: 'TO_1' | 'TO_2' | 'TO_3'; title: string; unlockWeek: number }[] = [
  { slot: 'TO_1', title: 'Paket TO #1', unlockWeek: 0 },
  { slot: 'TO_2', title: 'Paket TO #2', unlockWeek: 3 },
  { slot: 'TO_3', title: 'Paket TO #3', unlockWeek: 5 },
];
