import { SKD_2026_TOPICS_BY_CATEGORY } from './cpns2026';

export type ExamDomain = 'CPNS_SKD' | 'CPNS_SKB' | 'UTBK' | 'TES_IQ' | 'OTHER';

/**
 * Mengenali domain ujian dari nama/slug ExamGroup (atau judul sesi sebagai fallback)
 * untuk menampilkan preset dan visualisasi skor yang kontekstual.
 */
export function detectExamDomain(groupNameOrSlug?: string | null, fallbackTitle?: string | null): ExamDomain {
  const combined = `${groupNameOrSlug ?? ''} ${fallbackTitle ?? ''}`.toUpperCase();

  if (/\bSKB\b/.test(combined) || combined.includes('KOMPETENSI BIDANG')) {
    return 'CPNS_SKB';
  }
  if (/\bSKD\b/.test(combined) || combined.includes('CPNS')) {
    return 'CPNS_SKD';
  }
  if (combined.includes('UTBK') || combined.includes('SNBT')) {
    return 'UTBK';
  }
  if (/\bIQ\b/.test(combined) || combined.includes('TES IQ') || combined.includes('TEST IQ')) {
    return 'TES_IQ';
  }
  return 'OTHER';
}

/**
 * Daftar saran Sub-Materi / Kisi-Kisi berdasarkan kode kategori
 * untuk autocomplete di QuestionEditorModal.
 */
export const TOPICS_BY_CATEGORY_CODE: Record<string, string[]> = {
  ...SKD_2026_TOPICS_BY_CATEGORY,

  // CPNS SKB (Teknologi Informasi / Pranata Komputer & Administrasi / Manajemen ASN)
  'SKB-TI': [
    'Basis Data & SQL',
    'Jaringan Komputer & Protokol',
    'Struktur Data & Algoritma',
    'Keamanan Informasi & OWASP',
    'Rekayasa Perangkat Lunak & API',
    'Sistem Operasi & Arsitektur',
    'SPBE & Tata Kelola TI',
  ],
  'SKB-ASN': [
    'UU ASN & Sistem Merit',
    'Core Values BerAKHLAK',
    'Pelayanan Publik',
    'Tata Naskah & Administrasi Perkantoran',
    'SPBE & Transformasi Digital',
    'Disiplin & Kode Etik PNS',
    'Pengadaan Barang/Jasa Pemerintah',
  ],

  // UTBK-SNBT Terbaru (7 Subtes Resmi: TPS + Tes Literasi)
  PU: ['Penalaran Induktif', 'Penalaran Deduktif', 'Penalaran Kuantitatif'],
  PPU: ['Makna Kata & Imbuhan', 'Hubungan Antarkalimat', 'Kepaduan Paragraf'],
  PBM: ['Ejaan (EYD V)', 'Kalimat Efektif', 'Struktur & Konjungsi'],
  PK: ['Aljabar & Fungsi', 'Geometri & Sudut', 'Bilangan & Peluang', 'Statistika Dasar'],
  LBI: ['Ide Pokok & Simpulan', 'Inferensi Bacaan', 'Evaluasi Pernyataan Teks'],
  LBE: ['Main Idea & Purpose', 'Detail & Inference', 'Vocabulary in Context', 'Author Tone'],
  PM: ['Aritmetika Sosial', 'Pemodelan Persamaan', 'Peluang & Kombinatorika', 'Data & Grafik'],

  // Tes IQ
  'IQ-LOG': ['Silogisme Logis', 'Analogi Verbal', 'Penalaran Analitis', 'Deduksi Pernyataan'],
  'IQ-NUM': ['Deret Aritmetika', 'Deret Bertingkat', 'Pola Matriks Angka', 'Logika Bilangan'],
  'IQ-FIG': ['Matriks Pola 3x3', 'Rotasi & Pencerminan', 'Serial Gambar', 'Spasial & Kubus'],
};
