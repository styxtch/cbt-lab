export type CpnsFormationPresetId =
  | 'PACKAGE_DEFAULT'
  | 'SKD_UMUM'
  | 'SKD_CUMLAUDE_DIASPORA'
  | 'SKD_DISABILITAS_PAPUA'
  | 'SKD_DISABILITAS_NETRA'
  | 'SKD_OLAHRAGAWAN'
  | 'SKB_UMUM'
  | 'SKB_DISABILITAS_NETRA';

export interface CpnsFormationPreset {
  id: CpnsFormationPresetId;
  label: string;
  shortLabel: string;
  group: 'NONE' | 'SKD' | 'SKB';
  durationMinutes: number | null;
  cumulativePassingGrade: number | null;
  categoryPassingGradesByCode: Record<string, number | null>;
  supportsSkbBonus?: boolean;
  summary: string;
}

/**
 * Acuan resmi: Keputusan Menteri PANRB Nomor 674 Tahun 2026
 * tentang Mekanisme Seleksi Pengadaan PNS dan Nilai Ambang Batas SKD TA 2026.
 */
export const CPNS_2026_PRESETS: CpnsFormationPreset[] = [
  {
    id: 'PACKAGE_DEFAULT',
    label: 'Sesuai Pengaturan Paket (Default)',
    shortLabel: 'Default Paket',
    group: 'NONE',
    durationMinutes: null,
    cumulativePassingGrade: null,
    categoryPassingGradesByCode: {},
    summary: 'Menggunakan durasi dan passing grade bawaan paket soal.',
  },
  {
    id: 'SKD_UMUM',
    label: 'SKD 2026 — Kebutuhan Umum',
    shortLabel: 'SKD Umum',
    group: 'SKD',
    durationMinutes: 100,
    cumulativePassingGrade: null,
    categoryPassingGradesByCode: { TWK: 65, TIU: 80, TKP: 166 },
    summary: '100 menit · TWK ≥ 65, TIU ≥ 80, TKP ≥ 166 (110 soal: 30/35/45).',
  },
  {
    id: 'SKD_CUMLAUDE_DIASPORA',
    label: 'SKD 2026 — Cum Laude & Diaspora',
    shortLabel: 'SKD Cum Laude / Diaspora',
    group: 'SKD',
    durationMinutes: 100,
    cumulativePassingGrade: 311,
    categoryPassingGradesByCode: { TWK: null, TIU: 85, TKP: null },
    summary: '100 menit · Nilai Kumulatif SKD ≥ 311 dan TIU ≥ 85.',
  },
  {
    id: 'SKD_DISABILITAS_PAPUA',
    label: 'SKD 2026 — Disabilitas & Putra/Putri Papua',
    shortLabel: 'SKD Disabilitas / Papua',
    group: 'SKD',
    durationMinutes: 100,
    cumulativePassingGrade: 286,
    categoryPassingGradesByCode: { TWK: null, TIU: 60, TKP: null },
    summary: '100 menit · Nilai Kumulatif SKD ≥ 286 dan TIU ≥ 60.',
  },
  {
    id: 'SKD_DISABILITAS_NETRA',
    label: 'SKD 2026 — Disabilitas Sensorik Netra',
    shortLabel: 'SKD Disabilitas Netra',
    group: 'SKD',
    durationMinutes: 130,
    cumulativePassingGrade: 286,
    categoryPassingGradesByCode: { TWK: null, TIU: 60, TKP: null },
    summary: '130 menit · Nilai Kumulatif SKD ≥ 286 dan TIU ≥ 60.',
  },
  {
    id: 'SKD_OLAHRAGAWAN',
    label: 'SKD 2026 — Olahragawan Berprestasi',
    shortLabel: 'SKD Olahragawan',
    group: 'SKD',
    durationMinutes: 100,
    cumulativePassingGrade: null,
    categoryPassingGradesByCode: { TWK: null, TIU: null, TKP: null },
    summary: '100 menit · Tanpa ambang batas angka tetap (berdasarkan nilai terendah jalur).',
  },
  {
    id: 'SKB_UMUM',
    label: 'SKB 2026 — Umum (80 / 100 Soal)',
    shortLabel: 'SKB Umum',
    group: 'SKB',
    durationMinutes: 90,
    cumulativePassingGrade: null,
    categoryPassingGradesByCode: {},
    supportsSkbBonus: true,
    summary: '90 menit · Benar +5, Salah/Kosong 0 · Mendukung simulasi afirmasi +10%.',
  },
  {
    id: 'SKB_DISABILITAS_NETRA',
    label: 'SKB 2026 — Disabilitas Sensorik Netra',
    shortLabel: 'SKB Disabilitas Netra',
    group: 'SKB',
    durationMinutes: 120,
    cumulativePassingGrade: null,
    categoryPassingGradesByCode: {},
    supportsSkbBonus: true,
    summary: '120 menit · Benar +5, Salah/Kosong 0 · Mendukung simulasi afirmasi +10%.',
  },
];

export function getCpnsPresetById(id?: CpnsFormationPresetId): CpnsFormationPreset {
  return CPNS_2026_PRESETS.find((p) => p.id === id) ?? CPNS_2026_PRESETS[0];
}

/**
 * Kisi-kisi sub-materi resmi SKD CPNS 2026 (Lampiran I Huruf F KepmenPANRB 674/2026)
 */
export const SKD_2026_TOPICS_BY_CATEGORY: Record<string, string[]> = {
  TWK: [
    'Nasionalisme',
    'Integritas',
    'Bela Negara',
    'Empat Konsensus Kebangsaan',
    'Bahasa Indonesia',
  ],
  TIU: [
    'Verbal - Silogisme',
    'Verbal - Penalaran Induktif',
    'Verbal - Analitis',
    'Numerik - Berhitung',
    'Numerik - Deret Angka',
    'Numerik - Perbandingan Kuantitatif',
    'Numerik - Soal Cerita',
    'Figural - Serial',
    'Figural - Analogi',
    'Figural - Penalaran Matriks',
  ],
  TKP: [
    'Pelayanan Publik',
    'Jejaring Kerja',
    'Sosial Budaya',
    'Adaptasi TIK',
    'Profesionalisme',
    'Anti Radikalisme',
  ],
};
