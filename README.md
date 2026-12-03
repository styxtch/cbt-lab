# CBT Lab — Exam & Tryout Simulator

Aplikasi simulator ujian berbasis komputer (**Computer-Based Test / CBT**) modern yang berjalan **100% di browser**, dapat digunakan secara **offline (PWA)**, menyimpan seluruh data secara lokal di **IndexedDB**, dan siap di-deploy ke **Vercel** tanpa backend server.

## Fitur Utama

### Jenis Ujian & Skoring Fleksibel
- **CPNS SKD 2026 (KepmenPANRB No. 674/2026):** Mendukung TWK, TIU (`+5/0`), dan TKP (bobot opsi `1–5`), lengkap dengan preset jalur formasi (*Umum*, *Cum Laude & Diaspora* [PG Kumulatif ≥ 311 & TIU ≥ 85], *Disabilitas & Putra/Putri Papua*, *Disabilitas Sensorik Netra* [130 menit], dan *Olahragawan Berprestasi*).
- **CPNS SKB 2026:** Mendukung paket demo bidang **Teknologi Informasi / Pranata Komputer** & **Administrasi & Manajemen ASN**, preset durasi resmi (`90`/`120` menit), serta simulasi afirmasi **+10% skor maksimal** (dibatasi nilai maks SKB).
- **UTBK-SNBT Terbaru:** Mencakup 7 subtes resmi — **TPS** (*Penalaran Umum, PPU, PBM, Pengetahuan Kuantitatif*) dan **Tes Literasi** (*Literasi B. Indonesia, Literasi B. Inggris, Penalaran Matematika*) tanpa sistem minus, dilengkapi **estimasi skor skala 200–1000** di halaman hasil.
- **Tes IQ:** Mencakup *Logika & Verbal*, *Deret & Numerik*, serta *Pola Spasial / Figural* (termasuk ilustrasi diagram vektor SVG *offline*) dengan **estimasi skor IQ & klasifikasi simulasi** di halaman hasil.
- **Paket & Latihan Custom:** Bisa mengerjakan paket tryout penuh atau meracik latihan custom per kategori dan jumlah soal tertentu, dengan opsi acak urutan soal, acak opsi jawaban, dan *pause timer*.

### Bank Soal & Import Massal
- **Import Excel (`.xlsx`), CSV, dan JSON** lengkap dengan pratinjau validasi baris demi baris serta file template siap unduh.
- **Editor Soal Manual (CRUD):** Tambah, edit, dan hapus paket maupun butir soal secara langsung, lengkap dengan:
  - Rendering rumus matematika **LaTeX / KaTeX** *offline* (`$...$` dan `$$...$$`).
  - Unggah atau tempel (*Ctrl+V*) **gambar soal** dengan kompresi otomatis & *lightbox zoom*.
  - Tag **Sub-Materi / Kisi-Kisi (`topic`)** dengan saran *autocomplete*.
- **Pencarian, Filter, Urutkan & Pagination:** Pencarian instan, filter jenis ujian, pengurutan (*Terbaru, Terlama, Nama A–Z/Z–A, Soal Terbanyak, Durasi Terlama*), badge `DEMO`, serta *pagination* otomatis untuk koleksi paket dan riwayat yang banyak.

### Ruang Ujian CBT & Evaluasi
- **Navigasi Bebas & Tanda Ragu-Ragu:** Grid nomor soal interaktif dengan filter status (*Semua, Kosong, Ragu*) dan filter kategori.
- **Auto-Save & Resume:** Setiap jawaban, tanda ragu, dan sisa waktu tersimpan otomatis di IndexedDB sehingga aman saat *refresh* atau tab tertutup.
- **Pelacakan Durasi per Soal:** Stopwatch opsional per soal (dapat diaktifkan/dinonaktifkan di Pengaturan) dengan analisis rata-rata waktu menjawab, soal tercepat, dan soal terlama.
- **Kontrol Kenyamanan Ujian:** Ukuran huruf soal (`A-` / `A+`), toggle *Dark/Light Mode* (**Obsidian Slate**), mode layar penuh (*Fullscreen*), panduan pintasan keyboard (`?`), serta modal konfirmasi keluar dan kumpul ujian.
- **Scorecard, Tren Nilai & Review Pembahasan:** Grafik tren perkembangan nilai di Dashboard, evaluasi *passing grade* per kategori maupun kumulatif, **Analitik per Sub-Materi / Kisi-Kisi**, serta review jawaban benar dan pembahasan lengkap (tetap utuh walau paket asal dihapus).
- **Backup & Restore:** Ekspor dan impor seluruh data lokal dalam format JSON (mode *Replace* atau *Merge*).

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

| Perintah | Deskripsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server development Vite |
| `npm run build` | Type-check TypeScript (`tsc -b`) dan build produksi + PWA ke `dist/` |
| `npm run preview` | Menjalankan preview lokal dari hasil build `dist/` |
| `npm run test` | Menjalankan seluruh unit test dengan Vitest |
| `npm run test:watch` | Menjalankan Vitest dalam mode watch |
| `npm run typecheck` | Memeriksa tipe TypeScript tanpa menghasilkan output build |

## Format Import Soal

Buka menu **Bank Soal → Import Soal** untuk mengunduh template siap pakai (`.xlsx`, `.csv`, atau `.json`).

- **Kolom utama Excel / CSV:** `exam_group`, `category`, `sub_category`, `topic`, `scoring_type` (`STANDARD` atau `WEIGHTED_OPTION`), `question`, `option_a`–`option_e`, `correct_option`, `option_weights` (misal `A:1|B:2|C:3|D:4|E:5` untuk TKP), `correct_score`, `wrong_score`, `passing_grade`, `explanation`, `image_url`.
- **Rumus Matematika:** Gunakan sintaks LaTeX `$x^2 + 1$` (*inline*) atau `$$\frac{a}{b}$$` (*display*).

## Deploy ke Vercel

Proyek ini sudah menyertakan `vercel.json` untuk menangani *client-side routing* SPA serta header *cache-control* bagi Service Worker PWA (`sw.js` & `manifest.webmanifest`).

1. Push repositori ini ke GitHub / GitLab / Bitbucket.
2. Buka [Vercel](https://vercel.com), pilih **Add New Project**, lalu impor repositori.
3. Framework preset akan terdeteksi otomatis sebagai **Vite** (`Build Command: npm run build`, `Output Directory: dist`).
4. Klik **Deploy**.

## Lisensi

Proyek ini dibuat untuk keperluan pembelajaran dan simulasi latihan ujian mandiri.
