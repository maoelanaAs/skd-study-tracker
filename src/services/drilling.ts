import { SUBMATERI } from '@/constants/submateri';
import type { Category, DrillingSession } from '@/types';

/** Batas pengerjaan cepat (SKPL FR-04: target Minggu 5, ≤ 50 detik per soal). */
export const FAST_SECONDS_PER_QUESTION = 50;
/** Submateri baru dinilai penguasaannya setelah minimal 10 soal terkumpul (keputusan teknis, bukan SKPL). */
export const MIN_QUESTIONS_FOR_MASTERY = 10;

export interface DrillingInput {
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

export type FieldErrors = Record<string, string>;

const isInt = (n: number) => Number.isInteger(n);

export function validateDrilling(i: DrillingInput, today: string): FieldErrors {
  const e: FieldErrors = {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(i.date)) e.date = 'Tanggal wajib diisi.';
  else if (i.date > today) e.date = 'Tanggal tidak boleh di masa depan.';
  if (!isInt(i.totalQuestions) || i.totalQuestions < 1) e.totalQuestions = 'Jumlah soal minimal 1 (bilangan bulat).';
  if (!isInt(i.correctCount) || i.correctCount < 0) e.correctCount = 'Jumlah benar tidak boleh negatif.';
  if (!isInt(i.wrongCount) || i.wrongCount < 0) e.wrongCount = 'Jumlah salah tidak boleh negatif.';
  if (!isInt(i.blankCount) || i.blankCount < 0) e.blankCount = 'Jumlah kosong tidak boleh negatif.';
  if (!isInt(i.durationMinutes) || i.durationMinutes < 1) e.durationMinutes = 'Durasi minimal 1 menit (bilangan bulat).';
  if (!e.totalQuestions && !e.correctCount && !e.wrongCount && !e.blankCount) {
    const sum = i.correctCount + i.wrongCount + i.blankCount;
    if (sum > i.totalQuestions) e.correctCount = `Benar + salah + kosong (${sum}) melebihi jumlah soal (${i.totalQuestions}).`;
  }
  if (i.submateriId !== null) {
    const s = SUBMATERI.find((x) => x.id === i.submateriId);
    if (!s) e.submateriId = 'Submateri tidak dikenal.';
    else if (s.category !== i.category) e.submateriId = `Submateri bukan bagian dari ${i.category}.`;
  }
  return e;
}

/** Akurasi % = benar / jumlah soal (soal kosong dan salah sama-sama tidak benar). */
export const accuracyOf = (s: Pick<DrillingSession, 'correctCount' | 'totalQuestions'>) =>
  s.totalQuestions > 0 ? (s.correctCount / s.totalQuestions) * 100 : null;

export const secondsPerQuestion = (s: Pick<DrillingSession, 'durationMinutes' | 'totalQuestions'>) =>
  s.totalQuestions > 0 ? (s.durationMinutes * 60) / s.totalQuestions : null;

export const isFastSession = (s: Pick<DrillingSession, 'durationMinutes' | 'totalQuestions'>) => {
  const v = secondsPerQuestion(s);
  return v !== null && v <= FAST_SECONDS_PER_QUESTION;
};

export interface DrillingSummary {
  sessions: number;
  questions: number;
  correct: number;
  accuracy: number | null;
  /** Rata-rata detik per soal = total durasi / total soal. */
  avgSeconds: number | null;
}

export function summarize(list: DrillingSession[]): DrillingSummary {
  const questions = list.reduce((n, s) => n + s.totalQuestions, 0);
  const correct = list.reduce((n, s) => n + s.correctCount, 0);
  const minutes = list.reduce((n, s) => n + s.durationMinutes, 0);
  return {
    sessions: list.length,
    questions,
    correct,
    accuracy: questions > 0 ? (correct / questions) * 100 : null,
    avgSeconds: questions > 0 ? (minutes * 60) / questions : null,
  };
}

export interface DrillingFilters {
  category: Category | 'ALL';
  submateriId: string | 'ALL';
  from: string;
  to: string;
}
export const EMPTY_FILTERS: DrillingFilters = { category: 'ALL', submateriId: 'ALL', from: '', to: '' };

/** Terbaru lebih dulu. Filter periode inklusif. */
export function filterDrillings(list: DrillingSession[], f: DrillingFilters): DrillingSession[] {
  return list
    .filter((s) => (f.category === 'ALL' || s.category === f.category))
    .filter((s) => (f.submateriId === 'ALL' || s.submateriId === f.submateriId))
    .filter((s) => (!f.from || s.date >= f.from) && (!f.to || s.date <= f.to))
    .sort((a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : a.createdAt < b.createdAt ? 1 : -1));
}
