# SKD 2026 Study Tracker — Fase 1

Pendamping belajar pribadi untuk Seleksi Kompetensi Dasar (SKD) CPNS 2026 (target BPK, Kebutuhan Umum).
Fase 1 berisi fondasi proyek dan UI utama. Belum ada backend, login, atau PWA penuh.

## Menjalankan

Prasyarat: Node.js 18.18+ (disarankan 20 atau 22) dan npm.

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # pemeriksaan TypeScript
npm run build      # typecheck + production build ke dist/
npm run preview    # uji hasil build secara lokal
```

## Halaman

Dashboard, Jadwal, Roadmap, Drilling, Tryout, Error Log, Flashcard, Tidur, Analitik, Pengaturan.
Halaman yang logikanya menyusul menampilkan empty state, tanpa tombol palsu.

## Data

Data tersimpan di `localStorage` peramban (kunci `skd2026:data:v1`) melalui antarmuka `Repository`
di `src/services/storage.ts`. Fase 2 mengganti implementasinya dengan Dexie dan Supabase tanpa mengubah UI.
Gunakan Pengaturan → Ekspor JSON untuk mencadangkan data.

## Sumber angka

- Kepmen PANRB 674/2026, Lampiran I.F (struktur SKD) dan Lampiran II.B (ambang batas Kebutuhan Umum: TWK 65, TIU 80, TKP 166).
- SKPL v1.0 (baseline TO #1, target milestone dan zona aman, target tidur, resep setting Al Faiz).

Halaman Pengaturan menjalankan pemeriksaan konsistensi angka (jumlah soal, nilai maksimum, total ambang dan target).

## Deploy ke Vercel

Impor repositori GitHub di Vercel. Framework terdeteksi sebagai Vite; `vercel.json` sudah memuat rewrite untuk React Router.

## Upload ke GitHub lewat browser

1. Ekstrak ZIP di komputer.
2. Di GitHub, buat repositori baru (kosong, tanpa README).
3. Klik **uploading an existing file**, lalu seret **isi** folder `skd-study-tracker` (bukan folder luarnya).
4. Pastikan `.gitignore` ikut terunggah (file berawalan titik kadang tersembunyi di Finder/Explorer).
5. Klik **Commit changes**.
