import type { Submateri } from '@/types';

/** 21 submateri resmi SKD 2026 (Kepmen PANRB 674/2026, Lampiran I.F.1). */
export const SUBMATERI: Submateri[] = [
  { id: 'twk-nasionalisme', category: 'TWK', group: null, name: 'Nasionalisme' },
  { id: 'twk-integritas', category: 'TWK', group: null, name: 'Integritas' },
  { id: 'twk-bela-negara', category: 'TWK', group: null, name: 'Bela Negara' },
  { id: 'twk-empat-konsensus', category: 'TWK', group: null, name: 'Empat Konsensus Kebangsaan' },
  { id: 'twk-bahasa-indonesia', category: 'TWK', group: null, name: 'Bahasa Indonesia' },

  { id: 'tiu-silogisme', category: 'TIU', group: 'Verbal', name: 'Silogisme' },
  { id: 'tiu-penalaran-induktif', category: 'TIU', group: 'Verbal', name: 'Penalaran Induktif' },
  { id: 'tiu-analitis', category: 'TIU', group: 'Verbal', name: 'Analitis' },
  { id: 'tiu-berhitung', category: 'TIU', group: 'Numerik', name: 'Berhitung' },
  { id: 'tiu-deret-angka', category: 'TIU', group: 'Numerik', name: 'Deret Angka' },
  { id: 'tiu-perbandingan-kuantitatif', category: 'TIU', group: 'Numerik', name: 'Perbandingan Kuantitatif' },
  { id: 'tiu-soal-cerita', category: 'TIU', group: 'Numerik', name: 'Soal Cerita' },
  { id: 'tiu-serial', category: 'TIU', group: 'Figural', name: 'Serial' },
  { id: 'tiu-analogi', category: 'TIU', group: 'Figural', name: 'Analogi' },
  { id: 'tiu-penalaran-matriks', category: 'TIU', group: 'Figural', name: 'Penalaran Matriks' },

  { id: 'tkp-pelayanan-publik', category: 'TKP', group: null, name: 'Pelayanan Publik' },
  { id: 'tkp-jejaring-kerja', category: 'TKP', group: null, name: 'Jejaring Kerja' },
  { id: 'tkp-sosial-budaya', category: 'TKP', group: null, name: 'Sosial Budaya' },
  { id: 'tkp-tik', category: 'TKP', group: null, name: 'Teknologi Informasi & Komunikasi' },
  { id: 'tkp-profesionalisme', category: 'TKP', group: null, name: 'Profesionalisme' },
  { id: 'tkp-anti-radikalisme', category: 'TKP', group: null, name: 'Anti Radikalisme' },
];
