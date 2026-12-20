# PROJECT_STATE — SKD 2026 Study Tracker

Diperbarui: 20 Desember 2026 · Fase 1 selesai · Fase 2 selesai di tingkat kode (dengan catatan validasi di bawah).

## Identitas dan tujuan
Aplikasi web pribadi (single-user) untuk memantau persiapan SKD CPNS 2026 selama 6 pekan
(21 Des 2026 – 1 Feb 2027), ujian SKD 2–21 Feb 2027. Target: BPK, Kebutuhan Umum.
Bukan pengganti bank soal atau CAT; skor dan progres dicatat manual.

## Tech stack
React 18, TypeScript, Vite 5, Tailwind CSS 3, komponen gaya shadcn/ui (ditulis manual),
React Router 6, Recharts 2, Lucide React, **Dexie 4 (IndexedDB)** (Fase 2).
Disiapkan, belum diimplementasikan: Supabase, vite-plugin-pwa, deployment Vercel (hanya `vercel.json`).

## Struktur direktori
```
src/
  types/          tipe domain (Snapshot = baris tabel, AppData = bentuk UI)
  constants/      config (SKD, PROGRAM), submateri (21), schedule, roadmap, sleep, baseline, chart
  services/       dates (zona Jakarta), planner, scoring, drilling, mastery, tryout, sleep, checklist,
                  ids, schema, legacy, backup, bootstrap, repository/ (types, dexie, memory, index)
  store/          AppState.tsx (state UI + antrean tulis ke Repository)
  hooks/          useToday (tanggal Asia/Jakarta, diperbarui tiap 30 dtk)
  components/     ui/ (button, card, badge, progress, dialog, field), layout/, common/ (Toast, dll.)
  pages/          11 halaman, dimuat lazy lewat App.tsx
tests/            logic.test.ts (node:test, dijalankan dengan tsx)
```

## Halaman dan status
| Halaman | Rute | Status Fase 2 |
|---|---|---|
| Dashboard | / | Terhubung data aktual: checklist, roadmap, tryout, drilling, penguasaan, tidur |
| Jadwal | /jadwal | Ubah/tukar tipe hari, validasi dengan pesan spesifik, daftar aktivitas per hari |
| Roadmap | /roadmap | Centang, detail, tambah/ubah/hapus (konfirmasi), progres per pekan + keseluruhan, penanda "Inferensi" |
| Checklist (baru) | /checklist | Per tanggal, riwayat, tersimpan per tanggal (tidak hilang saat hari berganti) |
| Drilling | /drilling | Tambah/ubah/hapus, filter subtes/submateri/periode, akurasi, detik/soal, indikator Cepat, penguasaan 21 submateri |
| Tryout | /tryout | Tambah/ubah/hapus, filter periode, grafik, status per komponen, kuota Al Faiz |
| Tidur | /tidur | Tambah/ubah/hapus, durasi lewat tengah malam, rata-rata mingguan, banding target |
| Analitik | /analitik | Tetap (skor vs ambang vs target); kini membaca data tryout dari Dexie |
| Pengaturan | /pengaturan | Status migrasi/penyimpanan, ekspor/impor v2 (+impor v1), reset, pemeriksaan angka |
| Error Log, Flashcard | | Belum dikerjakan (Fase 3), tetap empty state |

Tidak ada di Fase 2 (sesuai batasan): Error Log lengkap, Flashcard, timer, notifikasi, Supabase, login, PWA, deployment.

## Skema Dexie (database `skd2026`, versi 1)
| Tabel | Kunci | Indeks lain | Isi |
|---|---|---|---|
| meta | key | – | penanda internal; `seed:v1` = migrasi/penyemaian selesai (waktu, sumber, jumlah baris) |
| dayPlans | date | – | tipe hari per tanggal (`dayType`, `updatedAt`) |
| checklists | date | – | `checks` {itemId: boolean} per tanggal, `updatedAt` |
| tasks | id | week, done | tugas roadmap (bawaan `origin: seed`, buatan pengguna `custom`), `inferred`, `done`, `completedAt` |
| drillings | id | date, category, submateriId | satu sesi = satu subtes; `submateriId` null = campuran |
| tryouts | id | date, packageSlot | skor TWK/TIU/TKP (nullable), jenis, slot paket, sumber, catatan |
| sleeps | id | `&date` (unik) | `date` = malam mulai tidur, `sleepTime`/`wakeTime` "HH:mm" |
| errorLogs | id | category | disiapkan untuk Fase 3 (kosong) |

Tidak ada relasi FK formal: `drillings.submateriId` merujuk id konstanta `SUBMATERI`; checklist merujuk id butir pada
`constants/schedule.ts`. Perubahan skema berikutnya: tambahkan `this.version(2).stores(...)` di `dexieRepository.ts`, jangan ubah versi 1.

Identitas: record buatan pengguna memakai UUID v4 (`crypto.randomUUID`). **Keputusan:** record bawaan memakai ID tetap supaya
penyemaian idempoten (baseline TO #1 = UUID tetap `7c1e0f3a-…0001`; tugas roadmap bawaan = ID mudah dibaca seperti `w3-to2`).
Cap waktu: ISO-8601 UTC (`createdAt`, `updatedAt`). Tanggal-hari memakai `YYYY-MM-DD` menurut Asia/Jakarta (`jakartaKey`).

## Arsitektur penyimpanan
- `Repository` (`services/repository/types.ts`): `loadAll`, `put(table,row)`, `remove(table,key)`, `replaceAll`.
  Implementasi: `DexieRepository` (produksi) dan `MemoryRepository` (uji + cadangan bila IndexedDB gagal/tidak ada).
- `AppState` memegang data di memori (UI langsung bereaksi), menulis ke Repository lewat antrean berurutan; galat tulis memunculkan banner.
- Rencana Supabase (Fase 4): tambahkan `SyncRepository` yang membungkus `DexieRepository` (Dexie tetap sumber baca, perubahan antre ke Supabase).
  Semua baris sudah punya `id`/kunci stabil dan `updatedAt` untuk last-write-wins (SKPL §5.4); UI tidak perlu berubah.

## Mekanisme migrasi (localStorage Fase 1 → Dexie)
1. Saat aplikasi dibuka: buka Dexie, cek `meta['seed:v1']`. Bila ada → selesai (idempoten).
2. Bila tidak: baca `skd2026:data:v1`. Ada & valid → konversi (`convertLegacy`); tidak ada → data awal (tugas bawaan + baseline TO #1); rusak → data awal + pesan, data lama tidak disentuh.
3. Tulis dengan **put-if-absent** dalam satu transaksi (tidak menimpa baris yang sudah ada).
4. **Verifikasi**: setiap kunci yang seharusnya ditulis dibaca kembali. Gagal → galat.
5. Baru setelah lolos, `seed:v1` ditulis. localStorage **tidak pernah dihapus** (tetap menjadi cadangan).
6. Gagal di langkah mana pun → status `failed`: aplikasi memakai `MemoryRepository` yang disemai dari data lama, banner peringatan tampil, dan Pengaturan menyediakan "Coba lagi". Perubahan pada mode ini tidak permanen.
Konversi: `weeklyDone` → `tasks.done`; `checks`/`dayTypes` → baris per tanggal; `totalScore` dibuang (total dihitung = 389); `weakestNotes` → `notes`;
sesi drilling lama (tidak pernah ada UI) dipetakan ke satu subtes, `wrongCount = soal − benar`.

## Logika perhitungan
- Tryout: total = TWK+TIU+TKP **hanya bila ketiganya terisi**. Status per komponen: kosong / di bawah ambang / di atas ambang / capai target. Lulus ambang = ketiga komponen ≥ PG masing-masing. Skor 0..maks, bilangan bulat. TO penuh wajib 3 skor; Simulasi Mandiri boleh melewati TKP (SKPL FR-06).
- Drilling: akurasi = benar/jumlah soal; detik/soal = durasi×60/soal; "Cepat" bila ≤ 50 dtk/soal (SKPL FR-04, target Minggu 5). Validasi: benar+salah+kosong ≤ soal; tanggal tidak di masa depan.
- Penguasaan submateri: hanya dari sesi dengan **satu** submateri; sesi campuran tidak dibagi; dinilai bila akumulasi ≥ 10 soal, di bawahnya "kurang data" (bukan 0%).
- Tidur: durasi = (bangun − tidur + 24 jam) mod 24 jam (waktu sama ditolak); target jam tidur: M1 ≤ 00.30, M2 ≤ 00.00, M3 ≤ 23.30, M4 ≤ 23.00 (rentang 22.30–23.00), M5–6 ≤ 22.30 (rentang 22.00–22.30); durasi ≥ 7 jam; bangun malam Jumat/Sabtu ≤ 08.30. Rata-rata hanya dari malam tercatat. Persiapan Awal tanpa target jam tidur.
- Jadwal: validator SKPL FR-02 Fase 1 dipertahankan (pesan kini menyebut jumlah hari). Penukaran hanya antar hari yang mengizinkan tipe lawannya (Sen–Kam saling tukar; Sab↔Min).

## Keputusan teknis / asumsi (bukan ketentuan resmi SKPL)
- Fase 1 (tetap berlaku): tanggal TO #1 sengaja kosong; angka dari satu sumber `constants/config.ts`; Simulasi M1=Minggu 1, Ulang TO #1=Minggu 2, Simulasi M4=Minggu 4 adalah **inferensi** (kini ditandai "Inferensi" di UI Roadmap); tipe hari bawaan hanya usulan.
- Minimal 10 soal untuk penilaian penguasaan (permintaan Fase 2, bukan SKPL).
- Perubahan jadwal yang melanggar aturan tetap disimpan dan diberi peringatan (tidak diblokir), agar pengguna bisa menyusun ulang bertahap.
- Checklist hanya bisa dicentang untuk tanggal ≤ hari ini (Jakarta); catatan teks pada checklist tidak dibuat karena SKPL FR-03 tidak mensyaratkannya.
- Riwayat checklist dihitung terhadap tipe hari tanggal itu saat ini; bila tipe hari diubah belakangan, pembilang/penyebut ikut berubah.
- Filter periode Tryout selalu menyertakan catatan tanpa tanggal (baseline).
- Waktu tidur diasumsikan pada rentang 18.00–05.59 untuk perbandingan target.
- Hapus tugas bawaan dibolehkan dengan konfirmasi; dapat dipulihkan lewat "Kembalikan data awal" (yang juga menghapus semua catatan).

## Dependency penting
`dexie ^4.0.8` (baru), `tsx ^4.19.1` (dev, untuk `npm run test`). `package-lock.json` **tidak disertakan** di ZIP Fase 2 karena tidak bisa dibuat tanpa jaringan: jalankan `npm install` lalu commit lock baru.

## Bug / kendala
- Saat meng-upgrade dari Fase 1 dengan menimpa folder, hapus manual `src/services/storage.ts` (file Fase 1 yang dihapus di Fase 2); bila tertinggal, `tsc` gagal.
- Diperbaiki setelah build pertama pengguna: TS2589 pada `db.transaction(...)` di `dexieRepository.ts` (dibungkus helper bertipe sempit `rw()`).
- `npm install`, `npm run build`, dan render di browser **belum pernah dijalankan** di lingkungan pembuatan (tanpa jaringan).
- Lapisan Dexie (`dexieRepository.ts`) belum pernah dijalankan terhadap IndexedDB nyata; hanya diperiksa tipenya terhadap stub API yang saya tulis sendiri. Logika migrasi diuji lewat `MemoryRepository` dengan kontrak yang sama.
- Komponen React/halaman diperiksa tipe dengan stub longgar untuk pustaka pihak ketiga, bukan tipe asli `@types/react`; galat tipe kecil mungkin muncul pada build pertama.
- Kelas Tailwind belum dikompilasi; tampilan belum diperiksa visual (mobile maupun desktop).
- Retry migrasi tidak menggabungkan perubahan yang dibuat saat mode memori.

## Pekerjaan berikutnya
- Fase 3: Error Log CRUD + Flashcard, timer sesi/pacing CAT, notifikasi, PWA (manifest + service worker).
- Fase 4: Supabase Auth + `SyncRepository` (lihat rencana di atas).

## Menjalankan
`npm install` → `npm run dev`. Uji: `npm run test`. Build: `npm run build`.

## Status validasi
| Pemeriksaan | Hasil |
|---|---|
| Sintaks TS/TSX seluruh file src + config (59 file) | Lulus |
| Resolusi import relatif, `@/`, dan dynamic import | Lulus |
| Type-check strict lapisan types/constants/services (termasuk Dexie vs stub) | Lulus |
| Type-check seluruh src dengan stub pustaka (noImplicitAny nonaktif) | Lulus, kecuali 3 artefak stub (useRef(null), impor CSS) |
| `npm run test` (13 uji: tanggal Jakarta, jadwal, skor, tryout, drilling, penguasaan, filter, tidur, checklist, migrasi, idempotensi, kegagalan verifikasi, cadangan, repository) | 13/13 lulus (dijalankan dengan tsx terpasang di sandbox) |
| Uji terhadap IndexedDB/Dexie asli | TIDAK TERVERIFIKASI |
| `npm install` / `npm run build` | TIDAK TERVERIFIKASI |
| Render dan interaksi di browser, tampilan mobile/desktop | TIDAK TERVERIFIKASI |
