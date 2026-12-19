# PROJECT_STATE — SKD 2026 Study Tracker

Diperbarui: 20 Desember 2026 · Fase 1 selesai (dengan catatan validasi di bawah).

## Identitas dan tujuan
Aplikasi web pribadi (single-user) untuk memantau persiapan SKD CPNS 2026 selama 6 pekan
(21 Des 2026 – 1 Feb 2027), ujian SKD 2–21 Feb 2027. Target: BPK, Kebutuhan Umum.
Bukan pengganti bank soal atau CAT; skor dan progres dicatat manual.

## Tech stack
React 18, TypeScript, Vite 5, Tailwind CSS 3, komponen gaya shadcn/ui (ditulis manual),
React Router 6, Recharts 2, Lucide React. Disiapkan, belum diimplementasikan: Dexie, Supabase, vite-plugin-pwa, Vercel.

## Struktur direktori
```
src/
  types/          tipe domain (AppData, TryoutRecord, DrillingLog, ...)
  constants/      config (SKD, PROGRAM), submateri (21), schedule, roadmap, sleep, baseline, chart
  services/       dates, scoring, planner, mastery, storage (Repository + localStorage)
  store/          AppState.tsx (context + persist ke Repository)
  components/     ui/ (button, card, badge, progress), layout/ (AppShell, nav), common/
  pages/          10 halaman, dimuat lazy lewat App.tsx
```

## Halaman
| Halaman | Rute | Status |
|---|---|---|
| Dashboard | / | Lengkap: countdown, pekan aktif, skor terakhir, checklist interaktif, grafik, tidur, drilling, submateri terlemah |
| Jadwal | /jadwal | Lengkap: pilih tipe hari per pekan, validasi aturan, resep Al Faiz |
| Roadmap | /roadmap | Lengkap: persiapan awal + 6 pekan, centang tugas |
| Drilling | /drilling | Master 21 submateri + tampilan penguasaan; input sesi belum ada |
| Tryout | /tryout | Baseline TO #1, grafik tren, slot terjadwal, pacing 100 menit; input belum ada |
| Error Log | /error-log | Empty state + daftar baca; CRUD belum ada |
| Flashcard | /flashcard | Empty state + tap-to-reveal dasar; ubah status paham belum ada |
| Tidur | /tidur | Tabel target; input belum ada |
| Analitik | /analitik | Skor vs ambang vs target, selisih ke target |
| Pengaturan | /pengaturan | Ekspor/impor JSON, reset, pemeriksaan konsistensi angka |

## Keputusan arsitektur
- Akses data lewat `Repository` agar penyimpanan dapat diganti tanpa menyentuh UI.
- `AppData` memakai `version: 1`; impor JSON menolak format lain.
- Warna grafik berupa hex (`constants/chart.ts`) karena atribut SVG tidak andal membaca `var()`.
- Semua angka ambang/target dari satu sumber (`constants/config.ts`), diperiksa oleh `validateConfig()`.
- Tidak ada data karangan: tanggal TO #1 sengaja `null`; riwayat drilling/tidur/error kosong.
- Penempatan Simulasi M1 (Minggu 1), Ulang TO #1 (Minggu 2), Simulasi M4 (Minggu 4) adalah inferensi dari urutan slot SKPL; TO #2 = Minggu 3 dan TO #3 = Minggu 5 tertulis eksplisit.
- Default tipe hari (Sen TIU, Sel PT, Rab TWK, Kam PT, Jum belajar, Sab tryout, Min PT) adalah usulan awal, bukan aturan.

## Dependency penting
Lihat `package.json`. Versi ditulis sebagai rentang caret dan belum pernah di-install di lingkungan pembuatan (tanpa jaringan).

## Bug / kendala
- `npm install` dan `npm run build` BELUM pernah dijalankan (sandbox tanpa jaringan). Kemungkinan ada galat tipe React/Recharts yang hanya muncul saat build nyata.
- Kode Artifact prototipe tidak dapat diakses; UI dirancang ulang dari spesifikasi, bukan disalin.
- Tampilan belum diuji visual di browser.
- Kelas Tailwind belum dikompilasi; periksa tampilan setelah `npm run dev`.

## Pekerjaan berikutnya
- Fase 2: Dexie, pencatatan drilling (FR-04), Error Log CRUD + Flashcard penuh (FR-05), form input tryout (FR-06), Supabase Auth + sinkronisasi, PWA (manifest, service worker).
- Fase 3: pelacak tidur (FR-07), timer sesi dan pacing CAT (FR-08), notifikasi.

## Menjalankan
`npm install` lalu `npm run dev`. Detail di README.md.

## Status validasi
| Pemeriksaan | Hasil |
|---|---|
| Struktur dan kelengkapan file | Lulus |
| Sintaks TS/TSX seluruh 42 file src + 2 config (parser TypeScript) | Lulus |
| Resolusi import relatif dan `@/` | Lulus |
| Type-check penuh lapisan types/constants/services (tsc strict) | Lulus |
| Uji logika (minggu aktif, countdown, ambang, validasi pekan, mastery; 28 asersi) | Lulus |
| Type-check komponen React/halaman | TIDAK TERVERIFIKASI (paket @types/react dll tidak tersedia offline) |
| `npm install` / `npm run build` | TIDAK TERVERIFIKASI |
| Render di browser | TIDAK TERVERIFIKASI |
