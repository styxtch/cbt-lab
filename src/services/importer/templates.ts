import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { db } from '../../db/database';

function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}`;
}

const SAMPLE_SHAPE_STEM_SVG = svgDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 110" width="360" height="110"><rect width="360" height="110" rx="12" fill="#FFF"/><rect x="14" y="15" width="80" height="80" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/><circle cx="54" cy="55" r="22" fill="#2563EB"/><path d="M104 55 H122 M116 49 L122 55 L116 61" stroke="#64748B" stroke-width="2.5" fill="none"/><rect x="132" y="15" width="80" height="80" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/><rect x="152" y="35" width="40" height="40" rx="5" fill="#2563EB"/><path d="M222 55 H240 M234 49 L240 55 L234 61" stroke="#64748B" stroke-width="2.5" fill="none"/><rect x="250" y="15" width="96" height="80" rx="10" fill="#EFF6FF" stroke="#2563EB" stroke-width="2" stroke-dasharray="5 4"/><text x="298" y="68" font-family="sans-serif" font-weight="800" font-size="34" fill="#2563EB" text-anchor="middle">?</text></svg>`
);

const SAMPLE_OPT_TRIANGLE_BLUE = svgDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="80" height="80"><rect width="80" height="80" rx="10" fill="#FFF"/><polygon points="40,14 66,64 14,64" fill="#2563EB"/></svg>`
);
const SAMPLE_OPT_CIRCLE_BLUE = svgDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="80" height="80"><rect width="80" height="80" rx="10" fill="#FFF"/><circle cx="40" cy="40" r="24" fill="#2563EB"/></svg>`
);
const SAMPLE_OPT_SQUARE_ORANGE = svgDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="80" height="80"><rect width="80" height="80" rx="10" fill="#FFF"/><rect x="18" y="18" width="44" height="44" rx="6" fill="#EA580C"/></svg>`
);
const SAMPLE_OPT_DIAMOND_GREEN = svgDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="80" height="80"><rect width="80" height="80" rx="10" fill="#FFF"/><polygon points="40,14 66,40 40,66 14,40" fill="#059669"/></svg>`
);

export const SAMPLE_CSV_TEMPLATE = `exam_group,category,sub_category,topic,scoring_type,question,option_a,option_b,option_c,option_d,option_e,correct_option,option_weights,correct_score,wrong_score,passing_grade,explanation,image_url,option_a_image,option_b_image,option_c_image,option_d_image,option_e_image
CPNS SKD,TWK,,Empat Konsensus Kebangsaan,STANDARD,"Lembaga negara yang berwenang menguji undang-undang terhadap UUD 1945 adalah...",Mahkamah Agung,Mahkamah Konstitusi,Komisi Yudisial,DPR,MPR,B,,5,0,65,"Sesuai Pasal 24C ayat (1) UUD 1945, Mahkamah Konstitusi berwenang menguji UU terhadap UUD 1945.",,,,,,
CPNS SKD,TIU,,Numerik - Berhitung,STANDARD,"Jika $2x + 6 = 14$, maka nilai dari $3x - 2$ adalah...",8,10,12,14,16,B,,5,0,80,"$2x = 8$ sehingga $x = 4$. Maka $3(4) - 2 = 10$.",,,,,,
CPNS SKD,TKP,,Jejaring Kerja,WEIGHTED_OPTION,"Saat deadline ketat, rekan satu tim mendadak sakit. Sikap Anda adalah...",Membiarkan tugasnya,Mengeluh ke atasan tanpa solusi,Menunggu rekan sembuh,Mengerjakan sendiri tanpa koordinasi,Berkoordinasi dengan tim dan atasan untuk membagi tugas agar target tercapai,,A:1|B:2|C:3|D:4|E:5,5,0,166,"Opsi E bernilai 5 karena mengutamakan kolaborasi dan pencapaian target tim.",,,,,,
CPNS SKB,SKB-TI,,Keamanan Informasi & OWASP,STANDARD,"Cara paling efektif mencegah serangan SQL Injection pada aplikasi web adalah...",Menyembunyikan URL login,Menggunakan parameterized queries (prepared statements),Menghapus kolom primary key,Mengganti port HTTP,Mematikan HTTPS,B,,5,0,,"Parameterized queries memisahkan struktur kueri SQL dari input pengguna sehingga input tidak dieksekusi sebagai perintah.",,,,,,
UTBK-SNBT,PK,,Aljabar & Fungsi,STANDARD,"Jika $f(x) = 3x - 4$ dan $g(x) = x^2 + 1$, maka nilai $(f \\circ g)(2)$ adalah...",7,9,11,13,15,C,,1,0,,"$g(2) = 2^2 + 1 = 5$, lalu $f(5) = 3(5) - 4 = 11$.",,,,,,
Tes IQ,IQ-FIG,,Serial Gambar,STANDARD,"Perhatikan urutan bentuk berwarna biru (lingkaran -> persegi -> ...). Bentuk warna biru berikutnya untuk melengkapi seri 3 bangun dasar adalah...",Segitiga biru,Lingkaran biru,Persegi oranye,Belah ketupat hijau,,A,,1,0,,"Pola seri mempertahankan warna biru dengan bangun berbeda (lingkaran, persegi, segitiga biru).","${SAMPLE_SHAPE_STEM_SVG}","${SAMPLE_OPT_TRIANGLE_BLUE}","${SAMPLE_OPT_CIRCLE_BLUE}","${SAMPLE_OPT_SQUARE_ORANGE}","${SAMPLE_OPT_DIAMOND_GREEN}",
`;

export const SAMPLE_JSON_TEMPLATE = {
  exam_group: 'CPNS SKD',
  package_title: 'Template Tryout CBT (Mendukung Gambar Soal & Opsi)',
  description:
    'Contoh file JSON mendukung kategori TWK, TIU (+5/0), TKP (bobot 1-5), rumus LaTeX, passing grade, serta gambar pada soal maupun opsi jawaban.',
  default_duration_minutes: 30,
  categories: [
    { code: 'TWK', name: 'Tes Wawasan Kebangsaan', passing_grade: 65 },
    { code: 'TIU', name: 'Tes Intelegensia Umum', passing_grade: 80 },
    { code: 'TKP', name: 'Tes Karakteristik Pribadi', passing_grade: 166 },
  ],
  questions: [
    {
      category_code: 'TWK',
      topic: 'Empat Konsensus Kebangsaan',
      scoring_type: 'STANDARD',
      correct_score: 5,
      wrong_score: 0,
      question: 'Semboyan Bhinneka Tunggal Ika diambil dari kitab Sutasoma karangan...',
      options: [
        { label: 'A', text: 'Mpu Prapanca', is_correct: false },
        { label: 'B', text: 'Mpu Tantular', is_correct: true },
        { label: 'C', text: 'Mpu Kanwa', is_correct: false },
        { label: 'D', text: 'Mpu Sedah', is_correct: false },
        { label: 'E', text: 'Mpu Panuluh', is_correct: false },
      ],
      explanation: 'Kitab Sutasoma ditulis oleh Mpu Tantular pada masa Kerajaan Majapahit.',
    },
    {
      category_code: 'TIU',
      topic: 'Figural - Serial',
      scoring_type: 'STANDARD',
      correct_score: 5,
      wrong_score: 0,
      question:
        'Perhatikan urutan bentuk berwarna biru berikut. Pilihan gambar yang tepat untuk mengisi kotak (?) adalah...',
      image_url: SAMPLE_SHAPE_STEM_SVG,
      options: [
        { label: 'A', text: 'Segitiga biru', image_url: SAMPLE_OPT_TRIANGLE_BLUE, is_correct: true },
        { label: 'B', text: 'Lingkaran biru', image_url: SAMPLE_OPT_CIRCLE_BLUE, is_correct: false },
        { label: 'C', text: 'Persegi oranye', image_url: SAMPLE_OPT_SQUARE_ORANGE, is_correct: false },
        { label: 'D', text: 'Belah ketupat hijau', image_url: SAMPLE_OPT_DIAMOND_GREEN, is_correct: false },
      ],
      explanation:
        'Contoh soal bergambar: field image_url bisa dipasang pada pertanyaan sekaligus di masing-masing opsi jawaban (boleh URL https://... atau Data URL data:image/...).',
    },
    {
      category_code: 'TKP',
      topic: 'Pelayanan Publik',
      scoring_type: 'WEIGHTED_OPTION',
      question:
        'Seorang pemohon layanan datang membawa berkas yang belum lengkap dan tampak kebingungan. Sikap Anda adalah...',
      options: [
        { label: 'A', text: 'Menolaknya langsung dan memintanya pulang', score_weight: 1 },
        { label: 'B', text: 'Menyuruhnya membaca papan pengumuman sendiri', score_weight: 2 },
        { label: 'C', text: 'Memintanya kembali lagi minggu depan', score_weight: 3 },
        { label: 'D', text: 'Menjelaskan berkas yang kurang secara singkat', score_weight: 4 },
        {
          label: 'E',
          text: 'Menjelaskan dengan ramah daftar berkas yang kurang beserta cara mengurusnya agar mudah dilengkapi',
          score_weight: 5,
        },
      ],
      explanation: 'Opsi E bernilai 5 karena mencerminkan pelayanan publik yang solutif dan ramah.',
    },
  ],
};

function triggerBrowserDownload(content: string, fileName: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadTemplateCsv(): void {
  triggerBrowserDownload(SAMPLE_CSV_TEMPLATE, 'template-soal-cbt.csv', 'text/csv;charset=utf-8;');
}

export function downloadTemplateJson(): void {
  triggerBrowserDownload(
    JSON.stringify(SAMPLE_JSON_TEMPLATE, null, 2),
    'template-soal-cbt.json',
    'application/json;charset=utf-8;'
  );
}

export function buildSampleXlsxWorkbook(): XLSX.WorkBook {
  const rows = [
    {
      exam_group: 'CPNS SKD',
      category: 'TWK',
      sub_category: '',
      topic: 'Empat Konsensus Kebangsaan',
      scoring_type: 'STANDARD',
      question: 'Lembaga negara yang berwenang menguji undang-undang terhadap UUD 1945 adalah...',
      option_a: 'Mahkamah Agung',
      option_b: 'Mahkamah Konstitusi',
      option_c: 'Komisi Yudisial',
      option_d: 'DPR',
      option_e: 'MPR',
      correct_option: 'B',
      option_weights: '',
      correct_score: 5,
      wrong_score: 0,
      passing_grade: 65,
      explanation:
        'Sesuai Pasal 24C ayat (1) UUD 1945, Mahkamah Konstitusi berwenang menguji UU terhadap UUD 1945.',
      image_url: '',
      option_a_image: '',
      option_b_image: '',
      option_c_image: '',
      option_d_image: '',
      option_e_image: '',
    },
    {
      exam_group: 'CPNS SKD',
      category: 'TIU',
      sub_category: '',
      topic: 'Numerik - Berhitung',
      scoring_type: 'STANDARD',
      question: 'Jika $2x + 6 = 14$, maka nilai dari $3x - 2$ adalah...',
      option_a: '8',
      option_b: '10',
      option_c: '12',
      option_d: '14',
      option_e: '16',
      correct_option: 'B',
      option_weights: '',
      correct_score: 5,
      wrong_score: 0,
      passing_grade: 80,
      explanation: '$2x = 8 \\Rightarrow x = 4$, maka $3(4) - 2 = 10$.',
      image_url: '',
      option_a_image: '',
      option_b_image: '',
      option_c_image: '',
      option_d_image: '',
      option_e_image: '',
    },
    {
      exam_group: 'CPNS SKD',
      category: 'TKP',
      sub_category: '',
      topic: 'Jejaring Kerja',
      scoring_type: 'WEIGHTED_OPTION',
      question: 'Saat deadline ketat, rekan satu tim mendadak sakit. Sikap Anda adalah...',
      option_a: 'Membiarkan tugasnya',
      option_b: 'Mengeluh ke atasan tanpa solusi',
      option_c: 'Menunggu rekan sembuh',
      option_d: 'Mengerjakan sendiri tanpa koordinasi',
      option_e: 'Berkoordinasi dengan tim dan atasan untuk membagi tugas agar target tercapai',
      correct_option: '',
      option_weights: 'A:1|B:2|C:3|D:4|E:5',
      correct_score: 5,
      wrong_score: 0,
      passing_grade: 166,
      explanation: 'Opsi E bernilai 5 karena mengutamakan kolaborasi dan pencapaian target tim.',
      image_url: '',
      option_a_image: '',
      option_b_image: '',
      option_c_image: '',
      option_d_image: '',
      option_e_image: '',
    },
    {
      exam_group: 'CPNS SKB',
      category: 'SKB-TI',
      sub_category: '',
      topic: 'Keamanan Informasi & OWASP',
      scoring_type: 'STANDARD',
      question: 'Cara paling efektif mencegah serangan SQL Injection pada aplikasi web adalah...',
      option_a: 'Menyembunyikan URL login',
      option_b: 'Menggunakan parameterized queries (prepared statements)',
      option_c: 'Menghapus kolom primary key',
      option_d: 'Mengganti port HTTP',
      option_e: 'Mematikan HTTPS',
      correct_option: 'B',
      option_weights: '',
      correct_score: 5,
      wrong_score: 0,
      passing_grade: '',
      explanation: 'Parameterized queries memisahkan struktur kueri SQL dari data input pengguna.',
      image_url: '',
      option_a_image: '',
      option_b_image: '',
      option_c_image: '',
      option_d_image: '',
      option_e_image: '',
    },
    {
      exam_group: 'UTBK-SNBT',
      category: 'PK',
      sub_category: '',
      topic: 'Aljabar & Fungsi',
      scoring_type: 'STANDARD',
      question: 'Jika $f(x) = 3x - 4$ dan $g(x) = x^2 + 1$, maka nilai $(f \\circ g)(2)$ adalah...',
      option_a: '7',
      option_b: '9',
      option_c: '11',
      option_d: '13',
      option_e: '15',
      correct_option: 'C',
      option_weights: '',
      correct_score: 1,
      wrong_score: 0,
      passing_grade: '',
      explanation: '$g(2) = 2^2 + 1 = 5$, kemudian $f(5) = 3(5) - 4 = 11$.',
      image_url: '',
      option_a_image: '',
      option_b_image: '',
      option_c_image: '',
      option_d_image: '',
      option_e_image: '',
    },
    {
      exam_group: 'Tes IQ',
      category: 'IQ-FIG',
      sub_category: '',
      topic: 'Serial Gambar',
      scoring_type: 'STANDARD',
      question:
        'Perhatikan urutan bentuk berwarna biru (lingkaran -> persegi -> ...). Bentuk warna biru berikutnya yang tepat adalah...',
      option_a: 'Segitiga biru',
      option_b: 'Lingkaran biru',
      option_c: 'Persegi oranye',
      option_d: 'Belah ketupat hijau',
      option_e: '',
      correct_option: 'A',
      option_weights: '',
      correct_score: 1,
      wrong_score: 0,
      passing_grade: '',
      explanation:
        'Pola seri mempertahankan warna biru dengan bangun berbeda. Kolom image_url dan option_a_image–option_e_image dapat diisi URL (https://...) atau Data URL (data:image/...).',
      image_url: SAMPLE_SHAPE_STEM_SVG,
      option_a_image: SAMPLE_OPT_TRIANGLE_BLUE,
      option_b_image: SAMPLE_OPT_CIRCLE_BLUE,
      option_c_image: SAMPLE_OPT_SQUARE_ORANGE,
      option_d_image: SAMPLE_OPT_DIAMOND_GREEN,
      option_e_image: '',
    },
  ];

  const sheet = XLSX.utils.json_to_sheet(rows);
  sheet['!cols'] = [
    { wch: 14 }, // exam_group
    { wch: 12 }, // category
    { wch: 14 }, // sub_category
    { wch: 24 }, // topic
    { wch: 16 }, // scoring_type
    { wch: 52 }, // question
    { wch: 24 }, // option_a
    { wch: 24 }, // option_b
    { wch: 24 }, // option_c
    { wch: 24 }, // option_d
    { wch: 28 }, // option_e
    { wch: 14 }, // correct_option
    { wch: 24 }, // option_weights
    { wch: 13 }, // correct_score
    { wch: 12 }, // wrong_score
    { wch: 14 }, // passing_grade
    { wch: 45 }, // explanation
    { wch: 28 }, // image_url
    { wch: 24 }, // option_a_image
    { wch: 24 }, // option_b_image
    { wch: 24 }, // option_c_image
    { wch: 24 }, // option_d_image
    { wch: 24 }, // option_e_image
  ];

  const guideRows = [
    { Kolom: 'exam_group', Wajib: 'Opsional', Keterangan: 'Jenis ujian, misal: CPNS SKD, CPNS SKB, UTBK-SNBT, atau Tes IQ.' },
    { Kolom: 'category', Wajib: 'Wajib', Keterangan: 'Kode/nama subtes (misal TWK, TIU, TKP, SKB-TI, PK, IQ-FIG).' },
    { Kolom: 'topic', Wajib: 'Opsional', Keterangan: 'Sub-materi / kisi-kisi untuk analitik kelemahan di Scorecard.' },
    { Kolom: 'scoring_type', Wajib: 'Opsional', Keterangan: 'STANDARD (benar/salah) atau WEIGHTED_OPTION (bobot 1-5 seperti TKP).' },
    { Kolom: 'question', Wajib: 'Wajib', Keterangan: 'Teks soal. Mendukung rumus matematika LaTeX: $x^2 + 1$ atau $$\\frac{a}{b}$$.' },
    { Kolom: 'option_a s/d option_e', Wajib: 'Min 2 opsi', Keterangan: 'Teks pilihan jawaban. Boleh dikosongkan jika opsi sudah memiliki gambar di option_x_image.' },
    { Kolom: 'correct_option', Wajib: 'Jika STANDARD', Keterangan: 'Huruf kunci jawaban benar (A, B, C, D, atau E).' },
    { Kolom: 'option_weights', Wajib: 'Jika WEIGHTED_OPTION', Keterangan: 'Bobot nilai tiap opsi, format: A:1|B:2|C:3|D:4|E:5.' },
    { Kolom: 'image_url', Wajib: 'Opsional', Keterangan: 'Gambar soal: isi URL (https://.../img.png) atau Data URL (data:image/...). Gambar mengambang di Excel tidak terbaca; untuk gambar lokal paling mudah unggah/Ctrl+V di Editor Soal setelah import.' },
    { Kolom: 'option_a_image s/d option_e_image', Wajib: 'Opsional', Keterangan: 'Gambar masing-masing opsi A-E (cocok untuk soal Figural / Tes IQ). Isi URL (https://...) atau Data URL (data:image/...), atau unggah langsung di Editor Soal setelah import.' },
  ];
  const guideSheet = XLSX.utils.json_to_sheet(guideRows);
  guideSheet['!cols'] = [{ wch: 30 }, { wch: 18 }, { wch: 90 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, 'BankSoal');
  XLSX.utils.book_append_sheet(wb, guideSheet, 'Panduan');
  return wb;
}

export const SAMPLE_ZIP_CSV_TEMPLATE = `exam_group,category,sub_category,topic,scoring_type,question,option_a,option_b,option_c,option_d,option_e,correct_option,option_weights,correct_score,wrong_score,passing_grade,explanation,image_url,option_a_image,option_b_image,option_c_image,option_d_image,option_e_image
CPNS SKD,TWK,,Empat Konsensus Kebangsaan,STANDARD,"Lembaga negara yang berwenang menguji undang-undang terhadap UUD 1945 adalah...",Mahkamah Agung,Mahkamah Konstitusi,Komisi Yudisial,DPR,MPR,B,,5,0,65,"Sesuai Pasal 24C ayat (1) UUD 1945, Mahkamah Konstitusi berwenang menguji UU terhadap UUD 1945.",,,,,,
CPNS SKD,TIU,,Numerik - Berhitung,STANDARD,"Jika $2x + 6 = 14$, maka nilai dari $3x - 2$ adalah...",8,10,12,14,16,B,,5,0,80,"$2x = 8$ sehingga $x = 4$. Maka $3(4) - 2 = 10$.",,,,,,
CPNS SKD,TIU,,Figural - Serial,STANDARD,"Perhatikan urutan bentuk berwarna biru pada gambar berikut (lingkaran -> persegi -> ?). Bentuk yang paling tepat untuk mengisi kotak bertanda tanya adalah...",Segitiga biru,Lingkaran biru,Persegi oranye,Belah ketupat hijau,,A,,5,0,80,"Pola seri mempertahankan warna biru dengan bangun datar berbeda (lingkaran, persegi, lalu segitiga biru).",images/soal_figural_01.png,images/opsi_01_a.png,images/opsi_01_b.png,images/opsi_01_c.png,images/opsi_01_d.png,
CPNS SKD,TKP,,Jejaring Kerja,WEIGHTED_OPTION,"Saat deadline ketat, rekan satu tim mendadak sakit. Sikap Anda adalah...",Membiarkan tugasnya,Mengeluh ke atasan tanpa solusi,Menunggu rekan sembuh,Mengerjakan sendiri tanpa koordinasi,Berkoordinasi dengan tim dan atasan untuk membagi tugas agar target tercapai,,A:1|B:2|C:3|D:4|E:5,5,0,166,"Opsi E bernilai 5 karena mengutamakan kolaborasi dan pencapaian target tim.",,,,,,
CPNS SKB,SKB-TI,,Keamanan Informasi & OWASP,STANDARD,"Cara paling efektif mencegah serangan SQL Injection pada aplikasi web adalah...",Menyembunyikan URL login,Menggunakan parameterized queries (prepared statements),Menghapus kolom primary key,Mengganti port HTTP,Mematikan HTTPS,B,,5,0,,"Parameterized queries memisahkan struktur kueri SQL dari input pengguna sehingga input tidak dieksekusi sebagai perintah.",,,,,,
UTBK-SNBT,PK,,Aljabar & Fungsi,STANDARD,"Jika $f(x) = 3x - 4$ dan $g(x) = x^2 + 1$, maka nilai $(f \\circ g)(2)$ adalah...",7,9,11,13,15,C,,1,0,,"$g(2) = 2^2 + 1 = 5$, lalu $f(5) = 3(5) - 4 = 11$.",,,,,,
`;

export const SAMPLE_ZIP_README = `============================================================
PANDUAN FORMAT ZIP & GAMBAR — CBT LAB SIMULATOR
============================================================

1. STRUKTUR FOLDER DI DALAM ZIP
------------------------------------------------------------
template-soal-gambar-cbt.zip
├── soal.csv                     (File utama daftar soal)
├── README-PANDUAN.txt           (Panduan ini)
└── images/                      (Folder khusus file gambar)
    ├── soal_figural_01.png      (Contoh gambar pertanyaan)
    ├── opsi_01_a.png            (Contoh gambar opsi A)
    ├── opsi_01_b.png            (Contoh gambar opsi B)
    ├── opsi_01_c.png            (Contoh gambar opsi C)
    └── opsi_01_d.png            (Contoh gambar opsi D)

File .zip ini bisa langsung Anda unggah ulang di menu
"Bank Soal -> Import Soal" untuk melihat contoh hasilnya.

2. CARA MENGGUNAKAN GAMBAR PADA SOAL & OPSI A-E
------------------------------------------------------------
- Format gambar didukung : .png, .jpg, .jpeg, .webp, .gif, .svg
- Gambar pertanyaan      : isi pada kolom "image_url"
- Gambar opsi jawaban    : isi pada kolom "option_a_image" s/d "option_e_image"
- Penulisan path gambar  : cukup tulis path relatif dari root ZIP
  (contoh: images/soal_figural_01.png) atau cukup nama filenya
  (contoh: soal_figural_01.png) — sistem akan mencocokkan otomatis.
- Opsi khusus gambar     : jika opsi jawaban hanya berupa gambar (misal soal
  figural), kolom teks "option_a" s/d "option_e" boleh dikosongkan.
- Penamaan file unik     : untuk paket soal besar (misal 110 soal), gunakan
  nama file unik per nomor soal agar tidak saling menimpa di folder images/,
  misalnya:
    - images/tiu_056_soal.png
    - images/tiu_056_opsi_a.png s/d images/tiu_056_opsi_e.png
- Alternatif selain ZIP  : kolom gambar juga mendukung URL publik (https://...)
  atau Data URL (data:image/...).

3. RINGKASAN KOLOM CSV
------------------------------------------------------------
- exam_group      : Jenis ujian (CPNS SKD, CPNS SKB, UTBK-SNBT, Tes IQ)
- category        : Kode subtes (TWK, TIU, TKP, SKB-TI, PK, IQ-FIG, dll.)
- sub_category    : Sub-kategori (opsional)
- topic           : Sub-materi / kisi-kisi (opsional, untuk analitik skor)
- scoring_type    : STANDARD (benar/salah) atau WEIGHTED_OPTION (TKP 1-5)
- question        : Teks soal (mendukung rumus LaTeX: $x^2 + 1$)
- option_a..e     : Teks pilihan jawaban A sampai E (boleh kosong jika pakai gambar)
- correct_option  : Kunci jawaban (A-E) khusus tipe STANDARD
- option_weights  : Bobot nilai khusus WEIGHTED_OPTION, contoh: A:1|B:2|C:3|D:4|E:5
- correct_score   : Poin benar (contoh: 5 untuk CPNS, 1 untuk UTBK)
- wrong_score     : Poin salah (contoh: 0)
- passing_grade   : Ambang batas kategori (opsional, contoh: 65 / 80 / 166)
- explanation     : Pembahasan soal (mendukung LaTeX)
- image_url       : Path/nama file gambar pertanyaan (contoh: images/soal_01.png)
- option_a_image  : Path/nama file gambar opsi A (begitu pula option_b_image..option_e_image)

4. CARA PACKING ULANG MENJADI ZIP
------------------------------------------------------------
1. Simpan daftar soal Anda sebagai 1 file soal.csv (UTF-8) bersama folder images/.
2. Pastikan setiap nama file di kolom image_url & option_a_image..option_e_image
   sama persis dengan nama file di dalam folder images/.
3. Blok file soal.csv dan folder images/ -> klik kanan -> Compress to ZIP file.
4. Unggah file .zip tersebut di menu "Bank Soal -> Import Soal" pada CBT Lab.
`;

// Minimal valid 1x1 transparent PNG fallback for headless/Node environments (e.g. Vitest)
const FALLBACK_TINY_PNG = new Uint8Array([
  137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0,
  0, 31, 21, 196, 137, 0, 0, 0, 13, 73, 68, 65, 84, 120, 156, 99, 248, 255, 255, 63, 0, 5, 254, 2,
  254, 167, 53, 129, 132, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
]);

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

async function renderCanvasToPngBytes(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): Promise<Uint8Array> {
  if (typeof document === 'undefined') {
    return FALLBACK_TINY_PNG;
  }
  try {
    const scale = 2; // 2x retina crispness
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return FALLBACK_TINY_PNG;

    ctx.scale(scale, scale);
    draw(ctx, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png')
    );
    if (!blob) return FALLBACK_TINY_PNG;
    return new Uint8Array(await blob.arrayBuffer());
  } catch {
    return FALLBACK_TINY_PNG;
  }
}

async function generateSampleZipPngImages(): Promise<Record<string, Uint8Array>> {
  const stemPng = await renderCanvasToPngBytes(360, 110, (ctx, w, h) => {
    // Card background
    drawRoundedRectPath(ctx, 0, 0, w, h, 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    // Box 1: Blue Circle
    drawRoundedRectPath(ctx, 14, 15, 80, 80, 10);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(54, 55, 22, 0, Math.PI * 2);
    ctx.fillStyle = '#2563EB';
    ctx.fill();

    // Arrow 1
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(104, 55);
    ctx.lineTo(122, 55);
    ctx.moveTo(116, 49);
    ctx.lineTo(122, 55);
    ctx.lineTo(116, 61);
    ctx.stroke();

    // Box 2: Blue Square
    drawRoundedRectPath(ctx, 132, 15, 80, 80, 10);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawRoundedRectPath(ctx, 152, 35, 40, 40, 5);
    ctx.fillStyle = '#2563EB';
    ctx.fill();

    // Arrow 2
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(222, 55);
    ctx.lineTo(240, 55);
    ctx.moveTo(234, 49);
    ctx.lineTo(240, 55);
    ctx.lineTo(234, 61);
    ctx.stroke();

    // Box 3: Dashed '?' Box
    ctx.save();
    drawRoundedRectPath(ctx, 250, 15, 96, 80, 10);
    ctx.fillStyle = '#EFF6FF';
    ctx.fill();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#2563EB';
    ctx.font = '800 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 298, 57);
  });

  const optAPng = await renderCanvasToPngBytes(96, 96, (ctx, w, h) => {
    drawRoundedRectPath(ctx, 0, 0, w, h, 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(48, 18);
    ctx.lineTo(78, 76);
    ctx.lineTo(18, 76);
    ctx.closePath();
    ctx.fillStyle = '#2563EB';
    ctx.fill();
  });

  const optBPng = await renderCanvasToPngBytes(96, 96, (ctx, w, h) => {
    drawRoundedRectPath(ctx, 0, 0, w, h, 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(48, 48, 28, 0, Math.PI * 2);
    ctx.fillStyle = '#2563EB';
    ctx.fill();
  });

  const optCPng = await renderCanvasToPngBytes(96, 96, (ctx, w, h) => {
    drawRoundedRectPath(ctx, 0, 0, w, h, 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    drawRoundedRectPath(ctx, 22, 22, 52, 52, 7);
    ctx.fillStyle = '#EA580C';
    ctx.fill();
  });

  const optDPng = await renderCanvasToPngBytes(96, 96, (ctx, w, h) => {
    drawRoundedRectPath(ctx, 0, 0, w, h, 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(48, 16);
    ctx.lineTo(80, 48);
    ctx.lineTo(48, 80);
    ctx.lineTo(16, 48);
    ctx.closePath();
    ctx.fillStyle = '#059669';
    ctx.fill();
  });

  return {
    'images/soal_figural_01.png': stemPng,
    'images/opsi_01_a.png': optAPng,
    'images/opsi_01_b.png': optBPng,
    'images/opsi_01_c.png': optCPng,
    'images/opsi_01_d.png': optDPng,
  };
}

export async function buildSampleZipArchive(): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file('soal.csv', SAMPLE_ZIP_CSV_TEMPLATE);
  zip.file('README-PANDUAN.txt', SAMPLE_ZIP_README);

  const images = await generateSampleZipPngImages();
  for (const [path, bytes] of Object.entries(images)) {
    zip.file(path, bytes);
  }

  return zip.generateAsync({ type: 'uint8array' });
}

export async function downloadTemplateZip(): Promise<void> {
  const bytes = await buildSampleZipArchive();
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/zip' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'template-soal-gambar-cbt.zip';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadTemplateXlsx(): void {
  const wb = buildSampleXlsxWorkbook();
  XLSX.writeFile(wb, 'template-soal-cbt.xlsx');
}

export async function exportPackageAsJson(packageId: string): Promise<string> {
  const pkg = await db.packages.get(packageId);
  if (!pkg) {
    throw new Error('Paket soal tidak ditemukan.');
  }
  const [group, questions, categories] = await Promise.all([
    db.examGroups.get(pkg.examGroupId),
    db.questions.where('packageId').equals(packageId).toArray(),
    db.categories.where('examGroupId').equals(pkg.examGroupId).toArray(),
  ]);

  const catMap = new Map(categories.map((c) => [c.id, c]));

  const payload = {
    exam_group: group?.name ?? 'Latihan Umum',
    package_title: pkg.title,
    description: pkg.description,
    default_duration_minutes: pkg.defaultDurationMinutes,
    ...(pkg.cumulativePassingGrade !== undefined && pkg.cumulativePassingGrade !== null
      ? { cumulative_passing_grade: pkg.cumulativePassingGrade }
      : {}),
    categories: pkg.categoryRules.map((r) => ({
      code: r.categoryCode,
      name: r.categoryName,
      passing_grade: r.passingGrade,
    })),
    questions: questions.map((q) => {
      const cat = catMap.get(q.categoryId);
      return {
        category_code: cat?.code ?? 'UMUM',
        ...(q.topic ? { topic: q.topic } : {}),
        scoring_type: q.scoringType,
        correct_score: q.correctScore,
        wrong_score: q.wrongScore,
        question: q.stem,
        ...(q.imageUrl ? { image_url: q.imageUrl } : {}),
        options: q.options.map((opt) =>
          q.scoringType === 'WEIGHTED_OPTION'
            ? {
                label: opt.label,
                text: opt.text,
                ...(opt.imageUrl ? { image_url: opt.imageUrl } : {}),
                score_weight: opt.scoreWeight ?? 0,
              }
            : {
                label: opt.label,
                text: opt.text,
                ...(opt.imageUrl ? { image_url: opt.imageUrl } : {}),
                is_correct: Boolean(opt.isCorrect),
              }
        ),
        explanation: q.explanation,
      };
    }),
  };

  const safeSlug = pkg.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'paket';
  const fileName = `${safeSlug}.json`;
  triggerBrowserDownload(JSON.stringify(payload, null, 2), fileName, 'application/json;charset=utf-8;');
  return fileName;
}
