import { SUBMATERI } from '@/constants/submateri';
import type { DrillingSession, Submateri } from '@/types';
import { MIN_QUESTIONS_FOR_MASTERY, summarize } from './drilling';

export type MasteryStatus = 'belum-ada' | 'kurang-data' | 'dinilai';

export interface MasteryRow {
  submateri: Submateri;
  sessions: number;
  questions: number;
  correct: number;
  status: MasteryStatus;
  /** Persen 0–100. null bila belum dinilai: data kosong atau < 10 soal (bukan 0%). */
  accuracy: number | null;
  avgSeconds: number | null;
}

/**
 * Penguasaan per submateri hanya dari sesi yang memilih tepat satu submateri.
 * Sesi campuran (submateriId null) tidak pernah dibagi ke submateri mana pun.
 */
export function computeMastery(sessions: DrillingSession[]): MasteryRow[] {
  return SUBMATERI.map((s) => {
    const own = sessions.filter((x) => x.submateriId === s.id);
    const sum = summarize(own);
    const status: MasteryStatus = sum.questions === 0 ? 'belum-ada' : sum.questions < MIN_QUESTIONS_FOR_MASTERY ? 'kurang-data' : 'dinilai';
    return {
      submateri: s,
      sessions: sum.sessions,
      questions: sum.questions,
      correct: sum.correct,
      status,
      accuracy: status === 'dinilai' ? sum.accuracy : null,
      avgSeconds: sum.avgSeconds,
    };
  });
}

export function weakestSubmateri(sessions: DrillingSession[], n: number) {
  return computeMastery(sessions)
    .filter((r): r is MasteryRow & { accuracy: number } => r.status === 'dinilai' && r.accuracy !== null)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, n)
    .map((r) => ({ submateri: r.submateri, accuracy: r.accuracy, questions: r.questions }));
}
