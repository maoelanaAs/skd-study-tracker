import { SUBMATERI } from '@/constants/submateri';
import type { DrillingLog, Submateri } from '@/types';

export interface MasteryRow {
  submateri: Submateri;
  sessions: number;
  questions: number;
  correct: number;
  /** Persen 0–100; null bila belum ada data. */
  accuracy: number | null;
}

/**
 * Akurasi per submateri. Sesi multi-submateri tidak memisahkan hasil per submateri,
 * sehingga hasil sesi dihitung untuk setiap submateri yang ditandai (diasumsikan proporsional).
 */
export function computeMastery(logs: DrillingLog[]): MasteryRow[] {
  return SUBMATERI.map((s) => {
    const related = logs.filter((l) => l.submateriIds.includes(s.id));
    const questions = related.reduce((n, l) => n + l.totalQuestions, 0);
    const correct = related.reduce((n, l) => n + l.correctCount, 0);
    return { submateri: s, sessions: related.length, questions, correct, accuracy: questions > 0 ? (correct / questions) * 100 : null };
  });
}

export function weakestSubmateri(logs: DrillingLog[], n: number) {
  return computeMastery(logs)
    .filter((r): r is MasteryRow & { accuracy: number } => r.accuracy !== null)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, n)
    .map((r) => ({ submateri: r.submateri, accuracy: r.accuracy }));
}
