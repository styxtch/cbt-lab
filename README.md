# CBT Lab — Exam & Tryout Simulator

Aplikasi simulator ujian berbasis komputer (**Computer-Based Test / CBT**) modern yang berjalan **100% di browser**, dapat digunakan secara **offline (PWA)**, dan menyimpan seluruh data secara lokal di **IndexedDB** tanpa backend server.

> **Live Demo:** https://cbt-lab-simulatorvercelapp.vercel.app/

## Fitur Utama

### Jenis Ujian & Skoring Fleksibel

- **CPNS SKD 2026 (KepmenPANRB No. 674/2026):** Mendukung TWK, TIU (`+5/0`), dan TKP (bobot opsi `1–5`), lengkap dengan preset jalur formasi (_Umum_, _Cum Laude & Diaspora_ [PG Kumulatif ≥ 311 & TIU ≥ 85], _Disabilitas & Putra/Putri Papua_, _Disabilitas Sensorik Netra_ [130 menit], dan _Olahragawan Berprestasi_).
- **CPNS SKB 2026:** Mendukung paket demo bidang **Teknologi Informasi / Pranata Komputer** & **Administrasi & Manajemen ASN**, preset durasi resmi (`90`/`120` menit), serta simulasi afirmasi **+10% skor maksimal** (dibatasi nilai maks SKB).
- **UTBK-SNBT Terbaru:** Mencakup 7 subtes resmi — **TPS** (_Penalaran Umum, PPU, PBM, Pengetahuan Kuantitatif_) dan **Tes Literasi** (_Literasi B. Indonesia, Literasi B. Inggris, Penalaran Matematika_) tanpa sistem minus, dilengkapi **estimasi skor skala 200–1000** di halaman hasil.
- **Tes IQ:** Mencakup _Logika & Verbal_, _Deret & Numerik_, serta _Pola Spasial / Figural_ (termasuk ilustrasi diagram vektor SVG _offline_) dengan **estimasi skor IQ & klasifikasi simulasi** di halaman hasil.
- **Paket & Latihan Custom:** Bisa mengerjakan paket tryout penuh atau meracik latihan custom per kategori dan jumlah soal tertentu, dengan opsi acak urutan soal, acak opsi jawaban, dan _pause timer_.

### Bank Soal & Import Massal

- **Import Excel (`.xlsx`), CSV, dan JSON** lengkap dengan pratinjau validasi baris demi baris serta file template siap unduh.
- **Editor Soal Manual (CRUD):** Tambah, edit, dan hapus paket maupun butir soal secara langsung, lengkap dengan:
  - Rendering rumus matematika **LaTeX / KaTeX** _offline_ (`$...$` dan `$$...$$`).
  - Unggah atau tempel (_Ctrl+V_) **gambar soal** dengan kompresi otomatis & _lightbox zoom_.
  - Tag **Sub-Materi / Kisi-Kisi (`topic`)** dengan saran _autocomplete_.
- **Pencarian, Filter, Urutkan & Pagination:** Pencarian instan, filter jenis ujian, pengurutan (_Terbaru, Terlama, Nama A–Z/Z–A, Soal Terbanyak, Durasi Terlama_), badge `DEMO`, serta _pagination_ otomatis untuk koleksi paket dan riwayat yang banyak.

### Ruang Ujian CBT & Evaluasi

- **Navigasi Bebas & Tanda Ragu-Ragu:** Grid nomor soal interaktif dengan filter status (_Semua, Kosong, Ragu_) dan filter kategori.
- **Auto-Save & Resume:** Setiap jawaban, tanda ragu, dan sisa waktu tersimpan otomatis di IndexedDB sehingga aman saat _refresh_ atau tab tertutup.
- **Pelacakan Durasi per Soal:** Stopwatch opsional per soal (dapat diaktifkan/dinonaktifkan di Pengaturan) dengan analisis rata-rata waktu menjawab, soal tercepat, dan soal terlama.
- **Kontrol Kenyamanan Ujian:** Ukuran huruf soal (`A-` / `A+`), toggle _Dark/Light Mode_ (**Obsidian Slate**), mode layar penuh (_Fullscreen_), panduan pintasan keyboard (`?`), serta modal konfirmasi keluar dan kumpul ujian.
- **Scorecard, Tren Nilai & Review Pembahasan:** Grafik tren perkembangan nilai di Dashboard, evaluasi _passing grade_ per kategori maupun kumulatif, **Analitik per Sub-Materi / Kisi-Kisi**, serta review jawaban benar dan pembahasan lengkap (tetap utuh walau paket asal dihapus).
- **Backup & Restore:** Ekspor dan impor seluruh data lokal dalam format JSON (mode _Replace_ atau _Merge_).

## Tech Stack

- **Framework & Build:** React 19, TypeScript, Vite 8
- **Styling & UI:** Tailwind CSS v4, Lucide Icons, Plus Jakarta Sans & JetBrains Mono (`@fontsource`)
- **Database Lokal & State:** Dexie.js (IndexedDB), `dexie-react-hooks`, Zustand
- **PWA & Offline:** `vite-plugin-pwa` (Workbox precache & update prompt)
- **Parsing & Konten:** SheetJS (`xlsx`), PapaParse, Zod, KaTeX
- **Testing:** Vitest, Testing Library, `fake-indexeddb`, jsdom

## Struktur Proyek

```text
├── public/                 # Aset statis & ikon PWA
├── src/
│   ├── components/         # Komponen UI reusable, feedback (Toast/Modal), & PWA manager
│   ├── constants/          # Preset CPNS 2026 & katalog domain/kisi-kisi ujian
│   ├── db/                 # Konfigurasi Dexie IndexedDB, tipe data, & paket demo
│   ├── features/
│   │   ├── dashboard/      # Dashboard & grafik tren nilai
│   │   ├── exam-runner/    # Ruang ujian CBT, timer, kartu soal, & navigasi grid
│   │   ├── exam-setup/     # Lobby ujian (Paket Tryout & Latihan Custom)
│   │   ├── history-review/ # Riwayat ujian, Scorecard, & Review pembahasan
│   │   ├── question-bank/  # Bank soal, detail paket, editor soal, & import wizard
│   │   └── settings/       # Pengaturan preferensi, Backup/Restore, & Reset data
│   ├── layouts/            # Layout utama (sidebar/topbar) & layout ruang ujian
│   ├── repositories/       # Abstraksi akses tabel IndexedDB
│   ├── services/           # Scoring engine, exam engine, backup, & importer (XLSX/CSV/JSON)
│   ├── stores/             # Zustand stores (exam, preferences, toast, confirm, pwa)
│   └── utils/              # Utilitas format waktu, kompresi gambar, & pengurutan paket
├── index.html
├── package.json
├── vercel.json             # Konfigurasi SPA rewrite & header cache PWA
└── vite.config.ts
```

## Memulai Secara Lokal

### Prasyarat

- Node.js 20+ dan npm

### Instalasi & Menjalankan

```bash
# 1. Install dependencies
npm install

# 2. Jalankan server development
npm run dev
```

Aplikasi akan berjalan di `http://localhost:5173`. Di halaman Dashboard, klik **Muat Paket Demo (CPNS, UTBK & Tes IQ)** untuk langsung mencoba 4 paket soal bawaan.

### Perintah Tersedia

| Perintah             | Deskripsi                                                            |
| :------------------- | :------------------------------------------------------------------- |
| `npm run dev`        | Menjalankan server development Vite                                  |
| `npm run build`      | Type-check TypeScript (`tsc -b`) dan build produksi + PWA ke `dist/` |
| `npm run preview`    | Menjalankan preview lokal dari hasil build `dist/`                   |
| `npm run test`       | Menjalankan seluruh unit test dengan Vitest                          |
| `npm run test:watch` | Menjalankan Vitest dalam mode watch                                  |
| `npm run typecheck`  | Memeriksa tipe TypeScript tanpa menghasilkan output build            |

## Format Import Soal & Penyimpanan Lokal

Buka menu **Bank Soal → Import Soal** untuk mengunduh template siap pakai (`.xlsx`, `.csv`, atau `.json`).

- **Kolom utama Excel / CSV:** `exam_group`, `category`, `sub_category`, `topic`, `scoring_type` (`STANDARD` atau `WEIGHTED_OPTION`), `question`, `option_a`–`option_e`, `correct_option`, `option_weights` (misal `A:1|B:2|C:3|D:4|E:5` untuk TKP), `correct_score`, `wrong_score`, `passing_grade`, `explanation`, `image_url`, serta `option_a_image`–`option_e_image` (gambar per pilihan jawaban, cocok untuk soal Figural / Tes IQ).
- **Cara pakai gambar:** Kolom `image_url` dan `option_a_image`–`option_e_image` menerima URL gambar (`https://...`), Data URL (`data:image/...`), atau **nama file lokal** (misal `fig_001_soal.png`) lalu unggah sebagai **1 file `.zip`** berisi file soal + folder gambar, atau pilih folder gambarnya langsung di Step 2 halaman Import agar otomatis dipasangkan dan tersimpan 100% offline. Kamu juga bisa unggah / `Ctrl+V` satuan lewat **Editor Soal**.
- **Rumus Matematika:** Gunakan sintaks LaTeX `$x^2 + 1$` (_inline_) atau `$$\frac{a}{b}$$` (_display_).

### Privasi & Data Lokal (Browser-Only)

- **Hanya tersimpan di browser masing-masing:** Seluruh soal yang kamu impor, soal yang dibuat/diedit secara manual, gambar soal, serta riwayat ujian hanya tersimpan secara lokal di **IndexedDB** pada browser dan perangkat yang sedang digunakan.
- **Tidak dibagikan ke pengguna lain:** Aplikasi ini tidak mengirimkan bank soal atau hasil ujianmu ke server mana pun, sehingga soal yang kamu unggah tidak akan muncul di perangkat/browser orang lain (maupun di mode _Incognito_ atau browser berbeda).
- **Berbagi & pindah perangkat:** Gunakan tombol **Ekspor ke JSON** di **Bank Soal** untuk membagikan paket soal ke perangkat lain, atau **Backup & Restore** di menu **Pengaturan** untuk mencadangkan seluruh data sebelum membersihkan _site data_ browser.

## Lisensi

Proyek ini dibuat untuk keperluan pembelajaran dan simulasi latihan ujian mandiri.
