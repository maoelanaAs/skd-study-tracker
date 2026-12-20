# SKD 2026 Study Tracker — Fase 2

Pendamping belajar pribadi untuk Seleksi Kompetensi Dasar (SKD) CPNS 2026 (target BPK, Kebutuhan Umum).
Fase 2 mengaktifkan logika inti (jadwal, roadmap, checklist, drilling, tryout, tidur) dengan penyimpanan
IndexedDB (Dexie). Belum ada backend, login, sinkronisasi cloud, atau PWA penuh.

## Menjalankan

Prasyarat: Node.js 18.18+ (disarankan 20 atau 22) dan npm.

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # pemeriksaan TypeScript
npm run test       # uji logika (migrasi, perhitungan, validasi)
npm run build      # typecheck + production build ke dist/
npm run preview    # uji hasil build secara lokal
```

Setelah `npm install`, commit juga `package-lock.json` yang baru (paket Dexie dan tsx ditambahkan di Fase 2).

## Data

- Penyimpanan utama: IndexedDB database `skd2026` lewat Dexie, di balik antarmuka `Repository`
  (`src/services/repository/`). UI tidak mengimpor Dexie.
- Data Fase 1 (localStorage `skd2026:data:v1`) dimigrasi otomatis satu kali saat pertama dibuka.
  Migrasi idempoten, diverifikasi, dan tidak menghapus data lama.
- Cadangan: Pengaturan → Ekspor/Impor JSON (format v2; ekspor v1 dari Fase 1 juga bisa diimpor).

## Sumber angka

- Kepmen PANRB 674/2026, Lampiran I.F (struktur SKD) dan Lampiran II.B (ambang batas Kebutuhan Umum: TWK 65, TIU 80, TKP 166).
- SKPL v1.0 (baseline TO #1, target milestone dan zona aman, target tidur, resep setting Al Faiz).

Detail keputusan teknis, skema, dan status validasi ada di `PROJECT_STATE.md`.

## Deploy ke Vercel

Impor repositori GitHub di Vercel. Framework terdeteksi sebagai Vite; `vercel.json` sudah memuat rewrite untuk React Router.
