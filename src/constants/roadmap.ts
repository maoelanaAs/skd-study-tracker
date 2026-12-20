import type { WeeklyTask } from '@/types';

/**
 * Roadmap 6 pekan. Item dibatasi pada yang tertulis di SKPL v1.0.
 * Penempatan "Simulasi M1" (Minggu 1), "Ulang TO #1" (Minggu 2) dan "Simulasi M4" (Minggu 4)
 * mengikuti urutan slot di SKPL FR-06 dan nomor M-nya; ubah di sini bila rencana berbeda.
 */
export const ROADMAP: WeeklyTask[] = [
  { id: 'w0-berkas', week: 0, category: 'ADMIN', title: 'Submit berkas SSCASN', note: 'Batas akhir 21 Desember 2026.' },
  { id: 'w0-kuota', week: 0, category: 'TO', title: 'Cek kuota paket TO Al Faiz', note: 'TO #1 sudah dikerjakan; TO #2 dan TO #3 masih baru.' },

  { id: 'w1-sim', week: 1, category: 'TO', title: 'Simulasi Mandiri M1', note: '35 soal TIU 35 menit, lalu 30 soal TWK 25 menit.', inferred: true },
  { id: 'w1-drill', week: 1, category: 'DRILLING', title: 'Drilling harian sesuai tipe hari' },
  { id: 'w1-review', week: 1, category: 'REVIEW', title: 'Review error log pekan ini' },
  { id: 'w1-sleep', week: 1, category: 'SLEEP', title: 'Tidur paling lambat 00.30' },

  { id: 'w2-to1', week: 2, category: 'TO', title: 'Ulang TO #1', note: 'Pembanding terhadap baseline 389.', inferred: true },
  { id: 'w2-drill', week: 2, category: 'DRILLING', title: 'Drilling harian sesuai tipe hari' },
  { id: 'w2-review', week: 2, category: 'REVIEW', title: 'Review error log pekan ini' },
  { id: 'w2-sleep', week: 2, category: 'SLEEP', title: 'Tidur paling lambat 00.00' },

  { id: 'w3-to2', week: 3, category: 'TO', title: 'TO #2 — milestone tengah jalan', note: 'Minimal 425 (TWK ≥ 95, TIU ≥ 130, TKP ≥ 200).' },
  { id: 'w3-drill', week: 3, category: 'DRILLING', title: 'Drilling harian sesuai tipe hari' },
  { id: 'w3-review', week: 3, category: 'REVIEW', title: 'Review error log pekan ini' },
  { id: 'w3-sleep', week: 3, category: 'SLEEP', title: 'Tidur paling lambat 23.30' },

  { id: 'w4-sim', week: 4, category: 'TO', title: 'Simulasi Mandiri M4', inferred: true },
  { id: 'w4-drill', week: 4, category: 'DRILLING', title: 'Drilling harian sesuai tipe hari' },
  { id: 'w4-review', week: 4, category: 'REVIEW', title: 'Review error log pekan ini' },
  { id: 'w4-sleep', week: 4, category: 'SLEEP', title: 'Tidur pukul 22.30–23.00' },

  { id: 'w5-to3', week: 5, category: 'TO', title: 'TO #3 — target zona aman BPK', note: 'Minimal 450 (TWK ≥ 105, TIU ≥ 145, TKP ≥ 200).' },
  { id: 'w5-speed', week: 5, category: 'DRILLING', title: 'Kecepatan rata-rata ≤ 50 detik per soal' },
  { id: 'w5-review', week: 5, category: 'REVIEW', title: 'Review error log pekan ini' },
  { id: 'w5-sleep', week: 5, category: 'SLEEP', title: 'Tidur pukul 22.00–22.30' },

  { id: 'w6-kartu', week: 6, category: 'ADMIN', title: 'Cek jadwal ujian dan cetak kartu ujian', note: 'Jendela 27 Januari – 1 Februari 2027.' },
  { id: 'w6-drill', week: 6, category: 'DRILLING', title: 'Drilling ringan sesuai tipe hari' },
  { id: 'w6-review', week: 6, category: 'REVIEW', title: 'Review error log pekan ini' },
  { id: 'w6-sleep', week: 6, category: 'SLEEP', title: 'Tidur pukul 22.00–22.30' },
];

export const WEEK_FOCUS: Record<number, string> = {
  0: 'Persiapan awal',
  1: 'Minggu 1',
  2: 'Minggu 2',
  3: 'Minggu 3 · milestone',
  4: 'Minggu 4',
  5: 'Minggu 5 · zona aman',
  6: 'Minggu 6 · final',
};
