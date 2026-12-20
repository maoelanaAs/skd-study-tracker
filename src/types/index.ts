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

/** Definisi tugas roadmap bawaan (konstanta, bukan record database). */
export interface WeeklyTask {
  id: string;
  week: number; // 0 = Persiapan Awal, 1..6
  title: string;
  category: WeeklyCategory;
  note?: string;
  /** Penempatan pekan adalah inferensi dari urutan slot SKPL, bukan ketentuan eksplisit. */
  inferred?: boolean;
}

/** Semua record yang disimpan memiliki cap waktu ISO-8601 (UTC). */
export interface Timestamps {
  createdAt: string;
  updatedAt: string;
}

export interface DayPlanRow {
  date: string; // YYYY-MM-DD (kunci)
  dayType: DayType;
  updatedAt: string;
}

export interface ChecklistDay {
  date: string; // YYYY-MM-DD (kunci)
  checks: Record<string, boolean>;
  updatedAt: string;
}

export interface RoadmapTask extends Timestamps {
  id: string;
  week: number;
  title: string;
  category: WeeklyCategory;
  note?: string;
  done: boolean;
  completedAt: string | null;
  origin: 'seed' | 'custom';
  inferred?: boolean;
}

export type EvalType = 'TO_FULL' | 'SIMULASI_MANDIRI' | 'CAT_BKN';
export type PackageSlot = 'TO_1' | 'TO_1_REPEAT' | 'TO_2' | 'TO_3' | 'SIM_M1' | 'SIM_M4' | 'OTHER';
export type TryoutSource = 'AL_FAIZ' | 'CAT_BKN' | 'LAINNYA';

export interface TryoutRecord extends Timestamps {
  id: string;
  title: string;
  evalType: EvalType;
  packageSlot: PackageSlot;
  source: TryoutSource;
  /** YYYY-MM-DD; null bila tanggal belum diketahui (tidak dikarang). */
  date: string | null;
  twkScore: number | null;
  twkCorrect?: number | null;
  tiuScore: number | null;
  tiuCorrect?: number | null;
  tkpScore: number | null;
  executionOrder?: string;
  remainingMinutes?: number;
  notes?: string;
}

/** Satu sesi = satu subtes. submateriId null = sesi campuran (tidak masuk penilaian per submateri). */
export interface DrillingSession extends Timestamps {
  id: string;
  date: string;
  category: Category;
  submateriId: string | null;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  durationMinutes: number;
  notes?: string;
}

/** Tanggal = tanggal malam mulai tidur (zona Asia/Jakarta). Waktu berformat HH:mm. */
export interface SleepLog extends Timestamps {
  id: string;
  date: string;
  sleepTime: string;
  wakeTime: string;
  notes?: string;
}

// Disiapkan untuk Fase 3 (belum ada UI penginputan).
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

/** Bentuk baris tabel (sama dengan tabel Dexie dan format cadangan). */
export interface Snapshot {
  dayPlans: DayPlanRow[];
  checklists: ChecklistDay[];
  tasks: RoadmapTask[];
  drillings: DrillingSession[];
  tryouts: TryoutRecord[];
  sleeps: SleepLog[];
  errors: ErrorLogEntry[];
}

/** Bentuk yang dipakai UI (dayPlans dan checklists berupa peta untuk akses cepat). */
export interface AppData {
  dayPlans: Record<string, DayType>;
  checklists: Record<string, ChecklistDay>;
  tasks: RoadmapTask[];
  drillings: DrillingSession[];
  tryouts: TryoutRecord[];
  sleeps: SleepLog[];
  errors: ErrorLogEntry[];
}

export type TableName = keyof Snapshot;
