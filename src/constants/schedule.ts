import type { ChecklistTemplateItem, DayType, Slot } from '@/types';

export const DAY_TYPE_LABEL: Record<DayType, string> = {
  INTI_TIU: 'Belajar Inti · TIU',
  INTI_TWK: 'Belajar Inti · TWK',
  PART_TIME: 'Part-Time',
  JUMAT_BEBAS: 'Jumat · Belajar',
  JUMAT_PT: 'Jumat · Part-Time',
  WEEKEND_PT: 'Akhir Pekan · Part-Time',
  WEEKEND_TO: 'Akhir Pekan · Tryout',
};

export const DAY_TYPE_HINT: Record<DayType, string> = {
  INTI_TIU: 'Sesi inti sore 16.00–17.45 fokus TIU.',
  INTI_TWK: 'Sesi inti sore 16.00–17.45 fokus TWK.',
  PART_TIME: 'Part-time driver online 16.00–17.45; belajar pasif saat menunggu.',
  JUMAT_BEBAS: 'Jumat sore dipakai belajar singkat.',
  JUMAT_PT: 'Jumat sore dipakai part-time (opsional).',
  WEEKEND_PT: 'Part-time mulai 09.00.',
  WEEKEND_TO: 'Tryout CAT / simulasi mandiri 09.30–11.15, bedah soal 13.30–15.00.',
};

/** Pilihan tipe hari per hari dalam pekan; indeks 0 = Senin. */
export const DAY_OPTIONS: DayType[][] = [
  ['INTI_TIU', 'INTI_TWK', 'PART_TIME'],
  ['INTI_TIU', 'INTI_TWK', 'PART_TIME'],
  ['INTI_TIU', 'INTI_TWK', 'PART_TIME'],
  ['INTI_TIU', 'INTI_TWK', 'PART_TIME'],
  ['JUMAT_BEBAS', 'JUMAT_PT'],
  ['WEEKEND_PT', 'WEEKEND_TO'],
  ['WEEKEND_PT', 'WEEKEND_TO'],
];

/** Usulan awal (bukan aturan): dapat diubah pengguna di halaman Jadwal. */
export const DEFAULT_DAY_TYPES: DayType[] = [
  'INTI_TIU',
  'PART_TIME',
  'INTI_TWK',
  'PART_TIME',
  'JUMAT_BEBAS',
  'WEEKEND_TO',
  'WEEKEND_PT',
];

export const SLOT_LABEL: Record<Slot, string> = {
  ISHOMA: 'ISHOMA · 12.00–13.00',
  TRANSISI: 'Jeda transisi · 16.00–16.10',
  LATIHAN: 'Sesi latihan',
  BEDAH: 'Bedah & error log',
  STOP: 'Batas stop belajar · 22.00',
};

export const SLOT_ORDER: Slot[] = ['ISHOMA', 'TRANSISI', 'LATIHAN', 'BEDAH', 'STOP'];

const item = (id: string, slot: Slot, label: string): ChecklistTemplateItem => ({ id, slot, label });

const ishoma = [
  item('ishoma-latihan', 'ISHOMA', 'Latihan 10–12 soal, timer 12 menit (1 menit/soal)'),
  item('ishoma-bedah', 'ISHOMA', 'Bedah soal 13 menit dan catat soal salah/ragu'),
];
const stop = item('stop-22', 'STOP', 'Berhenti belajar dan tutup layar pukul 22.00');

export function getChecklistTemplate(dayType: DayType): ChecklistTemplateItem[] {
  switch (dayType) {
    case 'INTI_TIU':
    case 'INTI_TWK': {
      const topic = dayType === 'INTI_TIU' ? 'TIU' : 'TWK';
      return [
        ...ishoma,
        item('transisi', 'TRANSISI', 'Siapkan meja, buka Al Faiz, atur timer'),
        item('sore-latihan', 'LATIHAN', `Drilling ${topic} 25–30 soal, timer 25–30 menit`),
        item('sore-bedah', 'BEDAH', `Bedah ${topic} sekitar 60 menit`),
        item('sore-errorlog', 'BEDAH', 'Masukkan soal penting ke error log'),
        stop,
      ];
    }
    case 'PART_TIME':
      return [
        ...ishoma,
        item('pt-review', 'LATIHAN', 'Baca pasif error log/flashcard saat menunggu orderan'),
        stop,
      ];
    case 'JUMAT_BEBAS':
      return [
        ...ishoma,
        item('transisi', 'TRANSISI', 'Siapkan meja, buka Al Faiz, atur timer'),
        item('jumat-latihan', 'LATIHAN', 'Drilling 20 soal, timer 20 menit'),
        item('jumat-bedah', 'BEDAH', 'Bedah soal dan perbarui error log'),
        stop,
      ];
    case 'JUMAT_PT':
      return [
        ...ishoma,
        item('pt-review', 'LATIHAN', 'Baca pasif error log/flashcard saat menunggu orderan'),
        stop,
      ];
    case 'WEEKEND_TO':
      return [
        item('to-sesi', 'LATIHAN', 'Tryout / simulasi mandiri 09.30–11.15'),
        item('to-bedah', 'BEDAH', 'Bedah soal mendalam 13.30–15.00'),
        item('to-errorlog', 'BEDAH', 'Catat skor dan error log hasil evaluasi'),
        stop,
      ];
    case 'WEEKEND_PT':
      return [
        item('pt-review', 'LATIHAN', 'Baca pasif error log/flashcard saat menunggu orderan'),
        stop,
      ];
  }
}

/** Kartu "Resep Setting Al Faiz" — SKPL FR-02. */
export const AL_FAIZ_RECIPES = [
  { id: 'ishoma', title: 'ISHOMA', setting: '10–12 soal · 12 menit', detail: '1 menit per soal, lalu 13 menit bedah.' },
  { id: 'sore-inti', title: 'Sore Inti', setting: '25–30 soal · 25–30 menit', detail: 'Dilanjutkan bedah sekitar 60 menit.' },
  { id: 'jumat', title: 'Jumat Sore', setting: '20 soal · 20 menit', detail: 'Sesi singkat sebelum akhir pekan.' },
  {
    id: 'weekend',
    title: 'Simulasi Mandiri Weekend',
    setting: '35 TIU · 35 menit, lalu 30 TWK · 25 menit',
    detail: 'TKP dilewati pada simulasi mandiri.',
  },
];

/** Pacing CAT penuh 100 menit — SKPL FR-08 (timer interaktif menyusul di Fase 3). */
export const CAT_PACING = [
  { label: 'TIU', minutes: 35 },
  { label: 'TWK', minutes: 25 },
  { label: 'TKP', minutes: 25 },
  { label: 'Review', minutes: 15 },
];
