import * as XLSX from 'xlsx';
import { db } from '../../db/database';

export const SAMPLE_CSV_TEMPLATE = `exam_group,category,sub_category,topic,scoring_type,question,option_a,option_b,option_c,option_d,option_e,correct_option,option_weights,correct_score,wrong_score,passing_grade,explanation
CPNS SKD,TWK,,Empat Konsensus Kebangsaan,STANDARD,"Lembaga negara yang berwenang menguji undang-undang terhadap UUD 1945 adalah...",Mahkamah Agung,Mahkamah Konstitusi,Komisi Yudisial,DPR,MPR,B,,5,0,65,"Sesuai Pasal 24C ayat (1) UUD 1945, Mahkamah Konstitusi berwenang menguji UU terhadap UUD 1945."
CPNS SKD,TIU,,Numerik - Berhitung,STANDARD,"Jika $2x + 6 = 14$, maka nilai dari $3x - 2$ adalah...",8,10,12,14,16,B,,5,0,80,"$2x = 8$ sehingga $x = 4$. Maka $3(4) - 2 = 10$."
CPNS SKD,TKP,,Jejaring Kerja,WEIGHTED_OPTION,"Saat deadline ketat, rekan satu tim mendadak sakit. Sikap Anda adalah...",Membiarkan tugasnya,Mengeluh ke atasan tanpa solusi,Menunggu rekan sembuh,Mengerjakan sendiri tanpa koordinasi,Berkoordinasi dengan tim dan atasan untuk membagi tugas agar target tercapai,,A:1|B:2|C:3|D:4|E:5,5,0,166,"Opsi E bernilai 5 karena mengutamakan kolaborasi dan pencapaian target tim."
CPNS SKB,SKB-TI,,Keamanan Informasi & OWASP,STANDARD,"Cara paling efektif mencegah serangan SQL Injection pada aplikasi web adalah...",Menyembunyikan URL login,Menggunakan parameterized queries (prepared statements),Menghapus kolom primary key,Mengganti port HTTP,Mematikan HTTPS,B,,5,0,,"Parameterized queries memisahkan struktur kueri SQL dari input pengguna sehingga input tidak dieksekusi sebagai perintah."
UTBK-SNBT,PK,,Aljabar & Fungsi,STANDARD,"Jika $f(x) = 3x - 4$ dan $g(x) = x^2 + 1$, maka nilai $(f \\circ g)(2)$ adalah...",7,9,11,13,15,C,,1,0,,"$g(2) = 2^2 + 1 = 5$, lalu $f(5) = 3(5) - 4 = 11$."
Tes IQ,IQ-NUM,,Deret Bertingkat,STANDARD,"Angka yang tepat untuk melengkapi deret $3, 6, 11, 18, 27, \\dots$ adalah...",34,36,38,40,42,C,,1,0,,"Selisih antar suku bertambah 2 secara berurutan (+3, +5, +7, +9, +11), sehingga $27 + 11 = 38$."
`;

export const SAMPLE_JSON_TEMPLATE = {
  exam_group: 'CPNS SKD',
  package_title: 'Template Tryout SKD CPNS',
  description: 'Contoh file JSON mendukung kategori TWK, TIU (+5/0), dan TKP (bobot 1-5) beserta passing grade.',
  default_duration_minutes: 30,
  categories: [
    { code: 'TWK', name: 'Tes Wawasan Kebangsaan', passing_grade: 65 },
    { code: 'TIU', name: 'Tes Intelegensia Umum', passing_grade: 80 },
    { code: 'TKP', name: 'Tes Karakteristik Pribadi', passing_grade: 166 },
  ],
  questions: [
    {
      category_code: 'TWK',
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
      scoring_type: 'STANDARD',
      correct_score: 5,
      wrong_score: 0,
      question: 'Jika 4x - 5 = 19, maka nilai x + 4 adalah...',
      options: [
        { label: 'A', text: '8', is_correct: false },
        { label: 'B', text: '9', is_correct: false },
        { label: 'C', text: '10', is_correct: true },
        { label: 'D', text: '11', is_correct: false },
        { label: 'E', text: '12', is_correct: false },
      ],
      explanation: '4x = 24 sehingga x = 6. Maka x + 4 = 10.',
    },
    {
      category_code: 'TKP',
      scoring_type: 'WEIGHTED_OPTION',
      question: 'Seorang pemohon layanan datang membawa berkas yang belum lengkap dan tampak kebingungan. Sikap Anda adalah...',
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
      explanation: 'Sesuai Pasal 24C ayat (1) UUD 1945, Mahkamah Konstitusi berwenang menguji UU terhadap UUD 1945.',
      image_url: '',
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
    },
    {
      exam_group: 'Tes IQ',
      category: 'IQ-NUM',
      sub_category: '',
      topic: 'Deret Bertingkat',
      scoring_type: 'STANDARD',
      question: 'Angka yang tepat untuk melengkapi deret $3, 6, 11, 18, 27, \\dots$ adalah...',
      option_a: '34',
      option_b: '36',
      option_c: '38',
      option_d: '40',
      option_e: '42',
      correct_option: 'C',
      option_weights: '',
      correct_score: 1,
      wrong_score: 0,
      passing_grade: '',
      explanation: 'Selisih bertingkat (+3, +5, +7, +9, +11), sehingga suku berikutnya $27 + 11 = 38$.',
      image_url: '',
    },
  ];

  const sheet = XLSX.utils.json_to_sheet(rows);
  sheet['!cols'] = [
    { wch: 15 },
    { wch: 12 },
    { wch: 14 },
    { wch: 18 },
    { wch: 52 },
    { wch: 24 },
    { wch: 24 },
    { wch: 24 },
    { wch: 24 },
    { wch: 30 },
    { wch: 14 },
    { wch: 24 },
    { wch: 13 },
    { wch: 12 },
    { wch: 14 },
    { wch: 45 },
    { wch: 20 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, 'BankSoal');
  return wb;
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
            ? { label: opt.label, text: opt.text, score_weight: opt.scoreWeight ?? 0 }
            : { label: opt.label, text: opt.text, is_correct: Boolean(opt.isCorrect) }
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
