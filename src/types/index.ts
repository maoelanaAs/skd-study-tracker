export type Category = 'TWK' | 'TIU' | 'TKP';

export type DayType =
  | 'INTI_TIU'
  | 'INTI_TWK'
  | 'PART_TIME'
  | 'JUMAT_BEBAS'
  | 'JUMAT_PT'
  | 'WEEKEND_PT'
  | 'WEEKEND_TO';

export type Slot = 'ISHOMA' | 'TRANSISI' | 'LATIHAN' | 'BEDAH' | 'STOP';

export interface ChecklistTemplateItem {
  id: string;
  label: string;
  slot: Slot;
}

export interface Submateri {
  id: string;
  category: Category;
  group: string | null;
  name: string;
}

export type WeeklyCategory = 'DRILLING' | 'TO' | 'ADMIN' | 'REVIEW' | 'SLEEP';

export interface WeeklyTask {
  id: string;
  week: number; // 0 = Persiapan Awal, 1..6
  title: string;
  category: WeeklyCategory;
  note?: string;
}

export type EvalType = 'TO_FULL' | 'SIMULASI_MANDIRI' | 'CAT_BKN';
export type PackageSlot = 'TO_1' | 'TO_1_REPEAT' | 'TO_2' | 'TO_3' | 'SIM_M1' | 'SIM_M4' | 'OTHER';

export interface TryoutRecord {
  id: string;
  title: string;
  evalType: EvalType;
  packageSlot: PackageSlot;
  /** YYYY-MM-DD; null bila tanggal belum diketahui (tidak dikarang). */
  date: string | null;
  twkScore: number | null;
  twkCorrect: number | null;
  tiuScore: number | null;
  tiuCorrect: number | null;
  tkpScore: number | null;
  totalScore: number | null;
  executionOrder?: string;
  remainingMinutes?: number;
  weakestNotes?: string;
}

// Tipe di bawah dipersiapkan untuk Fase 2 (belum ada UI penginputan).
export interface DrillingLog {
  id: string;
  date: string;
  slot: 'ISHOMA' | 'SORE' | 'JUMAT' | 'WEEKEND';
  submateriIds: string[];
  source: 'BANK_SOAL_ALFAIZ' | 'CAT_BKN' | 'LAINNYA';
  timerMode: 'OVERALL' | 'PER_QUESTION';
  totalQuestions: number;
  correctCount: number;
  durationMinutes: number;
  notes?: string;
}

export interface ErrorLogEntry {
  id: string;
  createdAt: string;
  category: Category;
  submateriId: string;
  sourceRef: string;
  questionSummary: string;
  mistakeType: string;
  shortcutNote: string;
  masteryStatus: 'NEW' | 'REVIEW' | 'MASTERED';
  lastReviewedAt?: string;
}

export interface SleepLog {
  date: string;
  weekNumber: number;
  sleepTime: string;
  wakeTime: string;
  durationHours: number;
  isOnTarget: boolean;
}

export interface AppData {
  version: 1;
  dayTypes: Record<string, DayType>;
  checks: Record<string, Record<string, boolean>>;
  weeklyDone: Record<string, boolean>;
  tryouts: TryoutRecord[];
  drillings: DrillingLog[];
  errors: ErrorLogEntry[];
  sleeps: SleepLog[];
}
