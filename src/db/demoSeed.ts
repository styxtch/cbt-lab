import { db, requestPersistentStorage } from './database';
import { categoryRepo } from '../repositories/categoryRepo';
import type { ExamPackage, Question } from './types';

export type DemoPackageKey = 'cpns-skd' | 'utbk-snbt' | 'cpns-skb' | 'tes-iq';

export interface DemoPackageCatalogItem {
  key: DemoPackageKey;
  title: string;
  shortTitle: string;
  badge: string;
  subtitle: string;
  questionCount: number;
  durationMinutes: number;
}

export const DEMO_PACKAGE_CATALOG: DemoPackageCatalogItem[] = [
  {
    key: 'cpns-skd',
    title: 'Tryout SKD CPNS Demo (TWK, TIU, TKP)',
    shortTitle: 'CPNS SKD 2026',
    badge: 'CPNS SKD',
    subtitle: 'TWK, TIU (termasuk Figural SVG), & TKP bobot 1–5 (KepmenPANRB 674/2026)',
    questionCount: 15,
    durationMinutes: 15,
  },
  {
    key: 'cpns-skb',
    title: 'Tryout SKB CPNS Demo (TI & Manajemen ASN)',
    shortTitle: 'CPNS SKB 2026',
    badge: 'CPNS SKB',
    subtitle: 'Bidang Teknologi Informasi / Pranata Komputer & Manajemen ASN (+5/0)',
    questionCount: 12,
    durationMinutes: 20,
  },
  {
    key: 'utbk-snbt',
    title: 'Tryout UTBK-SNBT Demo (TPS & Literasi)',
    shortTitle: 'UTBK-SNBT Terbaru',
    badge: 'UTBK-SNBT',
    subtitle: '7 Subtes Resmi (TPS & Tes Literasi) + estimasi skor skala 200–1000',
    questionCount: 14,
    durationMinutes: 20,
  },
  {
    key: 'tes-iq',
    title: 'Simulasi Tes IQ Demo (Logika, Numerik & Figural)',
    shortTitle: 'Tes IQ & Figural',
    badge: 'Tes IQ',
    subtitle: 'Logika & Verbal, Deret Numerik, dan Matriks Pola Spasial SVG offline',
    questionCount: 12,
    durationMinutes: 15,
  },
];

export interface DemoSeedSummary {
  packagesCreated: number;
  questionsCreated: number;
  alreadyExists: boolean;
  loadedKeys: DemoPackageKey[];
}

export interface SeedDemoOptions {
  selectedKeys?: DemoPackageKey[];
  stepDelayMs?: number;
  onStepStart?: (key: DemoPackageKey) => void;
  onStepComplete?: (key: DemoPackageKey, questionsAdded: number) => void;
  onFinalizing?: () => void;
}

function waitMs(ms: number): Promise<void> {
  return ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve();
}

/**
 * Ilustrasi SVG lokal (100% offline) untuk contoh soal TIU Figural - Serial (KepmenPANRB 674/2026):
 * Kotak 1: Panah ATAS + 1 titik
 * Kotak 2: Panah KANAN + 2 titik
 * Kotak 3: Panah BAWAH + 3 titik
 * Kotak 4: "?" (pola: rotasi 90° searah jarum jam & titik +1 -> Panah KIRI + 4 titik)
 */
const FIGURAL_SERIAL_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 160" width="640" height="160">
    <rect width="640" height="160" rx="14" fill="#FFFFFF"/>
    <g font-family="sans-serif" font-weight="700" font-size="13" fill="#64748B" text-anchor="middle">
      <text x="85" y="24">(1)</text>
      <text x="240" y="24">(2)</text>
      <text x="395" y="24">(3)</text>
      <text x="550" y="24">(4)</text>
    </g>
    <!-- Box 1: Arrow UP + 1 dot -->
    <rect x="25" y="34" width="120" height="108" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    <g stroke="#0F172A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <line x1="85" y1="100" x2="85" y2="56"/>
      <polyline points="72,69 85,56 98,69"/>
    </g>
    <circle cx="85" cy="122" r="5" fill="#2563EB"/>

    <!-- Arrow connector 1->2 -->
    <path d="M153 88 H172 M166 82 L172 88 L166 94" stroke="#94A3B8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>

    <!-- Box 2: Arrow RIGHT + 2 dots -->
    <rect x="180" y="34" width="120" height="108" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    <g stroke="#0F172A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <line x1="218" y1="78" x2="262" y2="78"/>
      <polyline points="249,65 262,78 249,91"/>
    </g>
    <circle cx="231" cy="122" r="5" fill="#2563EB"/>
    <circle cx="249" cy="122" r="5" fill="#2563EB"/>

    <!-- Arrow connector 2->3 -->
    <path d="M308 88 H327 M321 82 L327 88 L321 94" stroke="#94A3B8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>

    <!-- Box 3: Arrow DOWN + 3 dots -->
    <rect x="335" y="34" width="120" height="108" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    <g stroke="#0F172A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <line x1="395" y1="56" x2="395" y2="100"/>
      <polyline points="382,87 395,100 408,87"/>
    </g>
    <circle cx="377" cy="122" r="5" fill="#2563EB"/>
    <circle cx="395" cy="122" r="5" fill="#2563EB"/>
    <circle cx="413" cy="122" r="5" fill="#2563EB"/>

    <!-- Arrow connector 3->4 -->
    <path d="M463 88 H482 M476 82 L482 88 L476 94" stroke="#94A3B8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>

    <!-- Box 4: Question Mark -->
    <rect x="490" y="34" width="120" height="108" rx="12" fill="#EFF6FF" stroke="#2563EB" stroke-width="2" stroke-dasharray="6 4"/>
    <text x="550" y="102" font-family="sans-serif" font-weight="800" font-size="44" fill="#2563EB" text-anchor="middle">?</text>
  </svg>`
)}`;

/**
 * Ilustrasi SVG lokal (100% offline) untuk Tes IQ Matriks Pola 3x3 (Raven-style):
 * Baris 1 (Biru): Lingkaran | Persegi | Segitiga
 * Baris 2 (Hijau): Persegi | Segitiga | Lingkaran
 * Baris 3 (Oranye): Segitiga | Lingkaran | ? -> Persegi Oranye
 */
const IQ_MATRIX_3X3_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360" width="360" height="360">
    <rect width="360" height="360" rx="16" fill="#FFFFFF"/>
    <!-- Grid cells (3x3) -->
    <g fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2">
      <rect x="18" y="18" width="100" height="100" rx="12"/>
      <rect x="130" y="18" width="100" height="100" rx="12"/>
      <rect x="242" y="18" width="100" height="100" rx="12"/>
      <rect x="18" y="130" width="100" height="100" rx="12"/>
      <rect x="130" y="130" width="100" height="100" rx="12"/>
      <rect x="242" y="130" width="100" height="100" rx="12"/>
      <rect x="18" y="242" width="100" height="100" rx="12"/>
      <rect x="130" y="242" width="100" height="100" rx="12"/>
    </g>
    <!-- Question cell -->
    <rect x="242" y="242" width="100" height="100" rx="12" fill="#EFF6FF" stroke="#2563EB" stroke-width="2.5" stroke-dasharray="6 4"/>
    <text x="292" y="307" font-family="sans-serif" font-weight="800" font-size="44" fill="#2563EB" text-anchor="middle">?</text>

    <!-- Row 1 (Blue #2563EB): Circle, Square, Triangle -->
    <circle cx="68" cy="68" r="26" fill="#2563EB"/>
    <rect x="155" y="43" width="50" height="50" rx="6" fill="#2563EB"/>
    <polygon points="292,42 320,94 264,94" fill="#2563EB"/>

    <!-- Row 2 (Emerald #059669): Square, Triangle, Circle -->
    <rect x="43" y="155" width="50" height="50" rx="6" fill="#059669"/>
    <polygon points="180,154 208,206 152,206" fill="#059669"/>
    <circle cx="292" cy="180" r="26" fill="#059669"/>

    <!-- Row 3 (Orange #EA580C): Triangle, Circle, ? -->
    <polygon points="68,266 96,318 40,318" fill="#EA580C"/>
    <circle cx="180" cy="292" r="26" fill="#EA580C"/>
  </svg>`
)}`;

function makeIqShapeOptionSvg(shape: 'circle' | 'square' | 'triangle', fill: string): string {
  const glyph =
    shape === 'circle'
      ? `<circle cx="40" cy="40" r="24" fill="${fill}"/>`
      : shape === 'square'
      ? `<rect x="17" y="17" width="46" height="46" rx="6" fill="${fill}"/>`
      : `<polygon points="40,14 66,64 14,64" fill="${fill}"/>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="80" height="80"><rect width="80" height="80" rx="10" fill="#FFFFFF"/>${glyph}</svg>`
  )}`;
}

const IQ_OPT_CIRCLE_ORANGE = makeIqShapeOptionSvg('circle', '#EA580C');
const IQ_OPT_SQUARE_ORANGE = makeIqShapeOptionSvg('square', '#EA580C');
const IQ_OPT_SQUARE_BLUE = makeIqShapeOptionSvg('square', '#2563EB');
const IQ_OPT_TRIANGLE_ORANGE = makeIqShapeOptionSvg('triangle', '#EA580C');
const IQ_OPT_SQUARE_GREEN = makeIqShapeOptionSvg('square', '#059669');

/**
 * Ilustrasi SVG lokal (100% offline) untuk Tes IQ Analogi Transformasi Pola:
 * (A) Segitiga ATAS + 1 lingkaran -> (B) Segitiga BAWAH (rotasi 180°) + 2 lingkaran
 * (C) Panah KANAN + 2 kotak -> (D) ? -> Panah KIRI + 3 kotak
 */
const IQ_ROTATION_COUNT_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 260" width="600" height="260">
    <rect width="600" height="260" rx="14" fill="#FFFFFF"/>
    <g font-family="sans-serif" font-weight="700" font-size="13" fill="#64748B" text-anchor="middle">
      <text x="145" y="24">(A)</text>
      <text x="455" y="24">(B)</text>
      <text x="145" y="150">(C)</text>
      <text x="455" y="150">(D)</text>
    </g>

    <!-- Row 1: A -> B -->
    <rect x="55" y="32" width="180" height="94" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    <polygon points="145,46 172,92 118,92" fill="none" stroke="#0F172A" stroke-width="3.5" stroke-linejoin="round"/>
    <circle cx="145" cy="110" r="5.5" fill="#2563EB"/>

    <path d="M262 79 H332 M324 71 L332 79 L324 87" stroke="#64748B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>

    <rect x="365" y="32" width="180" height="94" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    <polygon points="455,94 482,48 428,48" fill="none" stroke="#0F172A" stroke-width="3.5" stroke-linejoin="round"/>
    <circle cx="445" cy="110" r="5.5" fill="#2563EB"/>
    <circle cx="465" cy="110" r="5.5" fill="#2563EB"/>

    <!-- Row 2: C -> D -->
    <rect x="55" y="158" width="180" height="86" rx="12" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
    <g stroke="#0F172A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <line x1="115" y1="190" x2="175" y2="190"/>
      <polyline points="160,176 175,190 160,204"/>
    </g>
    <rect x="132" y="218" width="11" height="11" rx="2" fill="#059669"/>
    <rect x="148" y="218" width="11" height="11" rx="2" fill="#059669"/>

    <path d="M262 201 H332 M324 193 L332 201 L324 209" stroke="#64748B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>

    <rect x="365" y="158" width="180" height="86" rx="12" fill="#EFF6FF" stroke="#2563EB" stroke-width="2.5" stroke-dasharray="6 4"/>
    <text x="455" y="216" font-family="sans-serif" font-weight="800" font-size="40" fill="#2563EB" text-anchor="middle">?</text>
  </svg>`
)}`;

export async function seedDemoPackages(options?: SeedDemoOptions): Promise<DemoSeedSummary> {
  const requestedKeys: DemoPackageKey[] =
    options?.selectedKeys && options.selectedKeys.length > 0
      ? options.selectedKeys
      : ['cpns-skd', 'utbk-snbt', 'cpns-skb', 'tes-iq'];
  const requestedSet = new Set<DemoPackageKey>(requestedKeys);
  const stepDelayMs = options?.stepDelayMs ?? 0;

  const existingPackages = await db.packages.toArray();
  const hasCpnsSkdDemo = existingPackages.some(
    (p) => p.title === 'Tryout SKD CPNS Demo (TWK, TIU, TKP)'
  );
  const hasCpnsSkbDemo = existingPackages.some(
    (p) => p.title === 'Tryout SKB CPNS Demo (TI & Manajemen ASN)'
  );
  const hasUtbkDemo = existingPackages.some(
    (p) => p.title === 'Tryout UTBK-SNBT Demo (TPS & Literasi)'
  );
  const hasTesIqDemo = existingPackages.some(
    (p) => p.title === 'Simulasi Tes IQ Demo (Logika, Numerik & Figural)'
  );

  const needCpnsSkd = requestedSet.has('cpns-skd') && !hasCpnsSkdDemo;
  const needUtbk = requestedSet.has('utbk-snbt') && !hasUtbkDemo;
  const needCpnsSkb = requestedSet.has('cpns-skb') && !hasCpnsSkbDemo;
  const needTesIq = requestedSet.has('tes-iq') && !hasTesIqDemo;

  if (!needCpnsSkd && !needUtbk && !needCpnsSkb && !needTesIq) {
    return { packagesCreated: 0, questionsCreated: 0, alreadyExists: true, loadedKeys: [] };
  }

  let packagesCreated = 0;
  let questionsCreated = 0;
  const loadedKeys: DemoPackageKey[] = [];
  const now = Date.now();

  // 1. CPNS SKD Demo Package (selaras kisi-kisi KepmenPANRB 674/2026)
  if (needCpnsSkd) {
    options?.onStepStart?.('cpns-skd');
    let addedCount = 0;
    await db.transaction(
      'rw',
      [db.examGroups, db.categories, db.packages, db.questions],
      async () => {
        const cpnsGroup = await categoryRepo.findOrCreateExamGroup(
          'CPNS SKD',
          'Seleksi Kompetensi Dasar CPNS 2026 meliputi TWK, TIU, dan TKP (KepmenPANRB No. 674 Tahun 2026).'
        );

        const twk = await categoryRepo.findOrCreateCategory({
          examGroupId: cpnsGroup.id,
          code: 'TWK',
          name: 'Tes Wawasan Kebangsaan',
          defaultScoringType: 'STANDARD',
          defaultCorrectScore: 5,
          defaultWrongScore: 0,
          defaultPassingGrade: 15,
        });

        const tiu = await categoryRepo.findOrCreateCategory({
          examGroupId: cpnsGroup.id,
          code: 'TIU',
          name: 'Tes Intelegensia Umum',
          defaultScoringType: 'STANDARD',
          defaultCorrectScore: 5,
          defaultWrongScore: 0,
          defaultPassingGrade: 15,
        });

        const tkp = await categoryRepo.findOrCreateCategory({
          examGroupId: cpnsGroup.id,
          code: 'TKP',
          name: 'Tes Karakteristik Pribadi',
          defaultScoringType: 'WEIGHTED_OPTION',
          defaultCorrectScore: 5,
          defaultWrongScore: 0,
          defaultPassingGrade: 18,
        });

        const cpnsPackageId = crypto.randomUUID();
        const cpnsQuestions: Question[] = [
          // TWK (5 soal — mencakup 5 kisi-kisi resmi 2026)
          {
            id: crypto.randomUUID(),
            packageId: cpnsPackageId,
            categoryId: twk.id,
            topic: 'Nasionalisme',
            stem: 'Pengamalan sila ketiga Pancasila "Persatuan Indonesia" dalam kehidupan bernegara paling tepat diwujudkan melalui sikap...',
            scoringType: 'STANDARD',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Mengutamakan kepentingan kelompok daerah sendiri dalam pembangunan nasional', isCorrect: false },
              { label: 'B', text: 'Menempatkan persatuan, kesatuan, serta kepentingan bangsa di atas kepentingan pribadi atau golongan', isCorrect: true },
              { label: 'C', text: 'Menyeragamkan seluruh adat istiadat daerah agar tidak terjadi perbedaan budaya', isCorrect: false },
              { label: 'D', text: 'Menutup diri dari kerja sama internasional demi menjaga kedaulatan', isCorrect: false },
              { label: 'E', text: 'Menghindari musyawarah agar keputusan cepat diambil', isCorrect: false },
            ],
            explanation:
              'Butir pengamalan sila ke-3 Pancasila menekankan penempatan persatuan, kesatuan, serta kepentingan dan keselamatan bangsa di atas kepentingan pribadi maupun golongan, tanpa menghapus keberagaman budaya.',
            createdAt: now,
          },
          {
            id: crypto.randomUUID(),
            packageId: cpnsPackageId,
            categoryId: twk.id,
            topic: 'Empat Konsensus Kebangsaan',
            stem: 'Berdasarkan UUD NRI Tahun 1945 setelah amandemen, lembaga negara yang berwenang memutus perselisihan tentang hasil pemilihan umum adalah...',
            scoringType: 'STANDARD',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Mahkamah Agung (MA)', isCorrect: false },
              { label: 'B', text: 'Komisi Yudisial (KY)', isCorrect: false },
              { label: 'C', text: 'Mahkamah Konstitusi (MK)', isCorrect: true },
              { label: 'D', text: 'Majelis Permusyawaratan Rakyat (MPR)', isCorrect: false },
              { label: 'E', text: 'Dewan Perwakilan Rakyat (DPR)', isCorrect: false },
            ],
            explanation:
              'Sesuai Pasal 24C ayat (1) UUD 1945, Mahkamah Konstitusi berwenang mengadili pada tingkat pertama dan terakhir yang putusannya bersifat final, termasuk memutus perselisihan hasil pemilihan umum.',
            createdAt: now + 1,
          },
          {
            id: crypto.randomUUID(),
            packageId: cpnsPackageId,
            categoryId: twk.id,
            topic: 'Integritas',
            stem: 'Seorang aparatur sipil negara menolak pemberian hadiah dari vendor pengadaan barang meskipun proses tender sudah selesai. Tindakan ini mencerminkan nilai integritas berupa...',
            scoringType: 'STANDARD',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Menolak gratifikasi yang berhubungan dengan jabatan', isCorrect: true },
              { label: 'B', text: 'Mengurangi efisiensi hubungan antar mitra kerja', isCorrect: false },
              { label: 'C', text: 'Menghindari tanggung jawab administrasi', isCorrect: false },
              { label: 'D', text: 'Sikap kaku yang tidak sesuai pelayanan publik', isCorrect: false },
              { label: 'E', text: 'Mengutamakan kepentingan pribadi di atas prosedur', isCorrect: false },
            ],
            explanation:
              'Hadiah yang berkaitan dengan jabatan dan berlawanan dengan kewajiban termasuk gratifikasi yang wajib ditolak/dilaporkan demi menjaga integritas ASN.',
            createdAt: now + 2,
          },
          {
            id: crypto.randomUUID(),
            packageId: cpnsPackageId,
            categoryId: twk.id,
            topic: 'Bela Negara',
            stem: 'Semboyan "Bhinneka Tunggal Ika" yang menjadi pemersatu bangsa dalam menjaga keutuhan NKRI berasal dari kitab Sutasoma karya...',
            scoringType: 'STANDARD',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Mpu Prapanca', isCorrect: false },
              { label: 'B', text: 'Mpu Sedah', isCorrect: false },
              { label: 'C', text: 'Mpu Kanwa', isCorrect: false },
              { label: 'D', text: 'Mpu Tantular', isCorrect: true },
              { label: 'E', text: 'Mpu Panuluh', isCorrect: false },
            ],
            explanation:
              'Ungkapan "Bhinneka Tunggal Ika tan hana dharma mangrwa" ditulis oleh Mpu Tantular dalam Kakawin Sutasoma pada masa Kerajaan Majapahit.',
            createdAt: now + 3,
          },
          {
            id: crypto.randomUUID(),
            packageId: cpnsPackageId,
            categoryId: twk.id,
            topic: 'Bahasa Indonesia',
            stem: 'Kalimat berikut yang menggunakan ejaan bahasa Indonesia (EYD V) secara baku dan efektif adalah...',
            scoringType: 'STANDARD',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Para peserta-peserta ujian diharapkan hadir di ruang seleksi tepat waktu.', isCorrect: false },
              { label: 'B', text: 'Meskipun demikian, analisa tersebut masih memerlukan data tambahan dari lapangan.', isCorrect: false },
              { label: 'C', text: 'Seluruh peserta ujian diwajibkan membawa kartu identitas asli saat verifikasi.', isCorrect: true },
              { label: 'D', text: 'Di dalam rapat itu membahas mengenai jadwal pelaksanaan pelatihan pegawai baru.', isCorrect: false },
              { label: 'E', text: 'Sistem aplikasi ini sudah di uji coba sejak minggu lalu di kantor pusat.', isCorrect: false },
            ],
            explanation:
              'Opsi C efektif dan baku. Opsi A pleonasme ("para peserta-peserta"), Opsi B tidak baku ("analisa" seharusnya "analisis"), Opsi D tidak memiliki subjek jelas, dan Opsi E salah penulisan awalan "diuji coba".',
            createdAt: now + 4,
          },

          // TIU (5 soal — mencakup Verbal [Silogisme & Penalaran Induktif], Numerik [Berhitung & Deret], dan Figural Serial SVG!)
          {
            id: crypto.randomUUID(),
            packageId: cpnsPackageId,
            categoryId: tiu.id,
            topic: 'Numerik - Berhitung',
            stem: 'Jika $3x + 7 = 28$, maka nilai dari $5x - 4$ adalah...',
            scoringType: 'STANDARD',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: '26', isCorrect: false },
              { label: 'B', text: '29', isCorrect: false },
              { label: 'C', text: '31', isCorrect: true },
              { label: 'D', text: '34', isCorrect: false },
              { label: 'E', text: '39', isCorrect: false },
            ],
            explanation: '$3x = 28 - 7 = 21$, sehingga $x = 7$. Maka $5(7) - 4 = 35 - 4 = 31$.',
            createdAt: now + 5,
          },
          {
            id: crypto.randomUUID(),
            packageId: cpnsPackageId,
            categoryId: tiu.id,
            topic: 'Numerik - Deret Angka',
            stem: 'Tentukan angka selanjutnya pada deret berikut: 4, 7, 13, 25, 49, ...',
            scoringType: 'STANDARD',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: '73', isCorrect: false },
              { label: 'B', text: '85', isCorrect: false },
              { label: 'C', text: '91', isCorrect: false },
              { label: 'D', text: '97', isCorrect: true },
              { label: 'E', text: '101', isCorrect: false },
            ],
            explanation:
              'Selisih antar suku berpola ×2: +3, +6, +12, +24, maka selisih berikutnya +48. Jadi $49 + 48 = 97$ (atau pola $2n - 1$).',
            createdAt: now + 6,
          },
          {
            id: crypto.randomUUID(),
            packageId: cpnsPackageId,
            categoryId: tiu.id,
            topic: 'Verbal - Silogisme',
            stem: 'Semua pegawai divisi IT mahir menggunakan SQL. Sebagian peserta pelatihan berasal dari divisi IT. Kesimpulan yang paling tepat adalah...',
            scoringType: 'STANDARD',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Semua peserta pelatihan mahir menggunakan SQL.', isCorrect: false },
              { label: 'B', text: 'Sebagian peserta pelatihan mahir menggunakan SQL.', isCorrect: true },
              { label: 'C', text: 'Semua pegawai yang mahir SQL adalah peserta pelatihan.', isCorrect: false },
              { label: 'D', text: 'Tidak ada peserta pelatihan yang mahir menggunakan SQL.', isCorrect: false },
              { label: 'E', text: 'Sebagian pegawai divisi IT tidak mahir menggunakan SQL.', isCorrect: false },
            ],
            explanation:
              'Karena sebagian peserta pelatihan termasuk divisi IT dan seluruh divisi IT mahir SQL, maka pasti sebagian peserta pelatihan mahir menggunakan SQL.',
            createdAt: now + 7,
          },
          {
            id: crypto.randomUUID(),
            packageId: cpnsPackageId,
            categoryId: tiu.id,
            topic: 'Verbal - Penalaran Induktif',
            stem: 'Dalam 4 bulan terakhir di Unit Layanan Publik X: pada Januari jumlah antrean online naik 20% dan waktu tunggu turun 15%; pada Februari antrean online naik 30% dan waktu tunggu turun 22%; pada Maret antrean online naik 35% dan waktu tunggu turun 25%; pada April antrean online naik 45% dan waktu tunggu turun 30%. Generalisasi paling tepat berdasarkan tren data tersebut adalah...',
            scoringType: 'STANDARD',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Kenaikan penggunaan antrean online tidak memengaruhi waktu tunggu loket.', isCorrect: false },
              { label: 'B', text: 'Semakin tinggi pemanfaatan antrean online, cenderung semakin singkat waktu tunggu layanan.', isCorrect: true },
              { label: 'C', text: 'Pada bulan Mei waktu tunggu dipastikan menjadi nol menit.', isCorrect: false },
              { label: 'D', text: 'Jumlah petugas loket selalu bertambah setiap awal bulan.', isCorrect: false },
              { label: 'E', text: 'Layanan tatap muka sudah dihapus seluruhnya sejak Januari.', isCorrect: false },
            ],
            explanation:
              'Penalaran induktif menarik generalisasi yang paling berpeluang benar dari pola data historis tanpa overclaiming. Data menunjukkan korelasi konsisten: kenaikan antrean online selalu diikuti penurunan waktu tunggu.',
            createdAt: now + 8,
          },
          {
            id: crypto.randomUUID(),
            packageId: cpnsPackageId,
            categoryId: tiu.id,
            topic: 'Figural - Serial',
            stem: 'Perhatikan urutan pola gambar (1), (2), dan (3) berikut. Gambar yang paling tepat untuk mengisi kotak (4) adalah...',
            imageUrl: FIGURAL_SERIAL_SVG,
            scoringType: 'STANDARD',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Panah menghadap ke atas dengan 4 titik biru', isCorrect: false },
              { label: 'B', text: 'Panah menghadap ke kiri dengan 4 titik biru', isCorrect: true },
              { label: 'C', text: 'Panah menghadap ke kiri dengan 3 titik biru', isCorrect: false },
              { label: 'D', text: 'Panah menghadap ke kanan dengan 4 titik biru', isCorrect: false },
              { label: 'E', text: 'Panah menghadap ke bawah dengan 5 titik biru', isCorrect: false },
            ],
            explanation:
              'Pola serial terdiri dari 2 aturan konsisten: (1) arah panah berputar 90° searah jarum jam setiap langkah (atas → kanan → bawah → kiri), dan (2) jumlah titik biru bertambah +1 setiap kotak (1 → 2 → 3 → 4).',
            createdAt: now + 9,
          },

          // TKP (5 soal — WEIGHTED_OPTION 1-5 sesuai aspek resmi 2026)
          {
            id: crypto.randomUUID(),
            packageId: cpnsPackageId,
            categoryId: tkp.id,
            topic: 'Pelayanan Publik',
            stem: 'Saat Anda bertugas di loket pelayanan publik, seorang warga lansia tampak kebingungan mengisi formulir digital di kios antrean sementara antrean mulai memanjang. Sikap Anda adalah...',
            scoringType: 'WEIGHTED_OPTION',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Memintanya membaca panduan di dinding agar belajar mandiri', scoreWeight: 1 },
              { label: 'B', text: 'Menyuruhnya meminta bantuan warga lain di belakangnya', scoreWeight: 2 },
              { label: 'C', text: 'Tetap melayani antrean dan baru membantunya setelah semua selesai', scoreWeight: 3 },
              { label: 'D', text: 'Menjelaskan langkah pengisian secara lisan dari balik meja loket', scoreWeight: 4 },
              { label: 'E', text: 'Meminta petugas pendamping atau segera membantunya mengisi dengan ramah tanpa mengganggu ketertiban antrean', scoreWeight: 5 },
            ],
            explanation:
              'Aspek Pelayanan Publik: Opsi E meraih poin tertinggi (5) karena proaktif, empatik pada kelompok rentan (lansia), sekaligus menjaga kelancaran antrean.',
            createdAt: now + 10,
          },
          {
            id: crypto.randomUUID(),
            packageId: cpnsPackageId,
            categoryId: tkp.id,
            topic: 'Jejaring Kerja',
            stem: 'Menjelang batas waktu pelaporan bulanan, rekan satu tim Anda mendadak harus izin karena musibah keluarga sehingga sebagian data belum rampung. Apa yang Anda lakukan?',
            scoringType: 'WEIGHTED_OPTION',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Membiarkan bagiannya kosong karena bukan tanggung jawab saya', scoreWeight: 1 },
              { label: 'B', text: 'Mengeluh kepada atasan bahwa laporan pasti terlambat karena rekan izin', scoreWeight: 2 },
              { label: 'C', text: 'Menunggu hingga rekan tersebut bisa dihubungi kembali', scoreWeight: 3 },
              { label: 'D', text: 'Mengerjakan sendiri seluruh tugasnya meski pekerjaan utama saya terganggu', scoreWeight: 4 },
              { label: 'E', text: 'Berkoordinasi dengan atasan dan anggota tim lain untuk membagi sisa tugas agar laporan selesai tepat waktu', scoreWeight: 5 },
            ],
            explanation:
              'Aspek Jejaring Kerja & Profesionalisme: Opsi E meraih poin 5 karena mengedepankan kolaborasi, komunikasi transparan dengan atasan, dan fokus pada target bersama.',
            createdAt: now + 11,
          },
          {
            id: crypto.randomUUID(),
            packageId: cpnsPackageId,
            categoryId: tkp.id,
            topic: 'Adaptasi TIK',
            stem: 'Instansi Anda baru saja menerapkan sistem arsip digital baru yang berbeda dari cara kerja lama. Beberapa rekan senior merasa kesulitan beradaptasi. Sikap Anda adalah...',
            scoringType: 'WEIGHTED_OPTION',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Ikut menggunakan cara manual sampai semua orang siap', scoreWeight: 1 },
              { label: 'B', text: 'Fokus menggunakan sistem baru sendiri tanpa memedulikan rekan lain', scoreWeight: 2 },
              { label: 'C', text: 'Menunggu jadwal pelatihan resmi dari bagian IT bulan depan', scoreWeight: 3 },
              { label: 'D', text: 'Mempelajari sistem baru dengan cepat dan membantu jika ada rekan yang bertanya', scoreWeight: 4 },
              { label: 'E', text: 'Mempelajari sistem baru, membuat catatan panduan ringkas, dan mengajak rekan senior berlatih bersama', scoreWeight: 5 },
            ],
            explanation:
              'Aspek Adaptasi TIK: Opsi E bernilai 5 karena tidak hanya cepat beradaptasi dengan teknologi, tetapi juga memberdayakan tim secara inisiatif.',
            createdAt: now + 12,
          },
          {
            id: crypto.randomUUID(),
            packageId: cpnsPackageId,
            categoryId: tkp.id,
            topic: 'Anti Radikalisme',
            stem: 'Di grup percakapan lingkungan kantor, seorang rekan meneruskan berita provokatif yang menyudutkan kelompok tertentu tanpa sumber jelas. Tindakan Anda yang paling tepat adalah...',
            scoringType: 'WEIGHTED_OPTION',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Ikut meneruskannya ke grup lain untuk menanyakan kebenarannya', scoreWeight: 1 },
              { label: 'B', text: 'Membalas dengan komentar emosional di grup agar ia jera', scoreWeight: 2 },
              { label: 'C', text: 'Mengabaikan pesan tersebut dan langsung keluar dari grup', scoreWeight: 3 },
              { label: 'D', text: 'Tidak menyebarkan ulang dan memilih diam agar tidak memicu debat', scoreWeight: 4 },
              { label: 'E', text: 'Memverifikasi fakta terlebih dahulu lalu mengingatkan dengan santun pentingnya cek sumber sebelum berbagi informasi', scoreWeight: 5 },
            ],
            explanation:
              'Aspek Anti Radikalisme: Opsi E bernilai 5 karena menghentikan disinformasi secara konstruktif, santun, dan berbasis verifikasi fakta.',
            createdAt: now + 13,
          },
          {
            id: crypto.randomUUID(),
            packageId: cpnsPackageId,
            categoryId: tkp.id,
            topic: 'Sosial Budaya',
            stem: 'Anda ditugaskan memimpin proyek lintas daerah dengan anggota tim yang memiliki latar belakang budaya dan gaya komunikasi berbeda. Langkah awal yang Anda ambil adalah...',
            scoringType: 'WEIGHTED_OPTION',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Meminta seluruh anggota mengikuti gaya kerja daerah saya agar seragam', scoreWeight: 1 },
              { label: 'B', text: 'Membagi tugas secara terpisah agar anggota tidak perlu sering berkomunikasi', scoreWeight: 2 },
              { label: 'C', text: 'Menyerahkan pembagian kerja sepenuhnya kepada masing-masing anggota tanpa arahan', scoreWeight: 3 },
              { label: 'D', text: 'Mengadakan rapat pembuka untuk menetapkan target dan jadwal proyek', scoreWeight: 4 },
              { label: 'E', text: 'Membangun ruang komunikasi inklusif, menyepakati aturan kolaborasi bersama, dan menghargai perspektif setiap anggota', scoreWeight: 5 },
            ],
            explanation:
              'Aspek Sosial Budaya: Opsi E mendapat poin 5 karena menciptakan lingkungan kerja inklusif sekaligus menyepakati standar kolaborasi yang jelas.',
            createdAt: now + 14,
          },
        ];

        const cpnsPackage: ExamPackage = {
          id: cpnsPackageId,
          examGroupId: cpnsGroup.id,
          title: 'Tryout SKD CPNS Demo (TWK, TIU, TKP)',
          description:
            'Paket simulasi ringkas sesuai kisi-kisi KepmenPANRB 674/2026: TWK (+5/0), TIU (+5/0 termasuk Penalaran Induktif & Figural SVG), serta TKP (bobot opsi 1–5).',
          defaultDurationMinutes: 15,
          cumulativePassingGrade: null,
          categoryRules: [
            { categoryId: twk.id, categoryCode: twk.code, categoryName: twk.name, passingGrade: 15, questionCount: 5 },
            { categoryId: tiu.id, categoryCode: tiu.code, categoryName: tiu.name, passingGrade: 15, questionCount: 5 },
            { categoryId: tkp.id, categoryCode: tkp.code, categoryName: tkp.name, passingGrade: 18, questionCount: 5 },
          ],
          sourceFormat: 'DEMO',
          isDemo: true,
          createdAt: now,
        };

        await db.packages.add(cpnsPackage);
        await db.questions.bulkAdd(cpnsQuestions);
        addedCount = cpnsQuestions.length;
      }
    );
    packagesCreated += 1;
    questionsCreated += addedCount;
    loadedKeys.push('cpns-skd');
    await waitMs(stepDelayMs);
    options?.onStepComplete?.('cpns-skd', addedCount);
  }

  // 2. UTBK-SNBT Terbaru Demo Package (7 Subtes Resmi: TPS + Tes Literasi, tanpa minus)
  if (needUtbk) {
    options?.onStepStart?.('utbk-snbt');
    let addedCount = 0;
    await db.transaction(
      'rw',
      [db.examGroups, db.categories, db.packages, db.questions],
      async () => {
        const utbkGroup = await categoryRepo.findOrCreateExamGroup(
          'UTBK-SNBT',
          'Ujian Tulis Berbasis Komputer — Seleksi Nasional Berdasarkan Tes meliputi TPS dan Tes Literasi (tanpa sistem minus).'
        );

        const pu = await categoryRepo.findOrCreateCategory({
          examGroupId: utbkGroup.id,
          code: 'PU',
          name: 'Penalaran Umum',
          defaultScoringType: 'STANDARD',
          defaultCorrectScore: 1,
          defaultWrongScore: 0,
          defaultPassingGrade: null,
        });

        const ppu = await categoryRepo.findOrCreateCategory({
          examGroupId: utbkGroup.id,
          code: 'PPU',
          name: 'Pengetahuan & Pemahaman Umum',
          defaultScoringType: 'STANDARD',
          defaultCorrectScore: 1,
          defaultWrongScore: 0,
          defaultPassingGrade: null,
        });

        const pbm = await categoryRepo.findOrCreateCategory({
          examGroupId: utbkGroup.id,
          code: 'PBM',
          name: 'Pemahaman Bacaan & Menulis',
          defaultScoringType: 'STANDARD',
          defaultCorrectScore: 1,
          defaultWrongScore: 0,
          defaultPassingGrade: null,
        });

        const pk = await categoryRepo.findOrCreateCategory({
          examGroupId: utbkGroup.id,
          code: 'PK',
          name: 'Pengetahuan Kuantitatif',
          defaultScoringType: 'STANDARD',
          defaultCorrectScore: 1,
          defaultWrongScore: 0,
          defaultPassingGrade: null,
        });

        const lbi = await categoryRepo.findOrCreateCategory({
          examGroupId: utbkGroup.id,
          code: 'LBI',
          name: 'Literasi Bahasa Indonesia',
          defaultScoringType: 'STANDARD',
          defaultCorrectScore: 1,
          defaultWrongScore: 0,
          defaultPassingGrade: null,
        });

        const lbe = await categoryRepo.findOrCreateCategory({
          examGroupId: utbkGroup.id,
          code: 'LBE',
          name: 'Literasi Bahasa Inggris',
          defaultScoringType: 'STANDARD',
          defaultCorrectScore: 1,
          defaultWrongScore: 0,
          defaultPassingGrade: null,
        });

        const pm = await categoryRepo.findOrCreateCategory({
          examGroupId: utbkGroup.id,
          code: 'PM',
          name: 'Penalaran Matematika',
          defaultScoringType: 'STANDARD',
          defaultCorrectScore: 1,
          defaultWrongScore: 0,
          defaultPassingGrade: null,
        });

        const utbkPackageId = crypto.randomUUID();
        const utbkQuestions: Question[] = [
          // PU (2)
          {
            id: crypto.randomUUID(),
            packageId: utbkPackageId,
            categoryId: pu.id,
            topic: 'Penalaran Deduktif',
            stem: 'Semua peserta yang lolos seleksi administrasi mengikuti tahap wawancara. Sebagian pendaftar beasiswa tidak mengikuti tahap wawancara. Simpulan yang paling tepat adalah...',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Semua pendaftar beasiswa lolos seleksi administrasi', isCorrect: false },
              { label: 'B', text: 'Sebagian pendaftar beasiswa tidak lolos seleksi administrasi', isCorrect: true },
              { label: 'C', text: 'Tidak ada pendaftar beasiswa yang mengikuti tahap wawancara', isCorrect: false },
              { label: 'D', text: 'Semua peserta wawancara adalah pendaftar beasiswa', isCorrect: false },
              { label: 'E', text: 'Sebagian peserta yang tidak ikut wawancara tetap lolos administrasi', isCorrect: false },
            ],
            explanation:
              'Dengan kontraposisi (Jika Lolos → Wawancara, maka Tidak Wawancara → Tidak Lolos), sebagian pendaftar beasiswa yang tidak ikut wawancara pasti tidak lolos seleksi administrasi.',
            createdAt: now + 20,
          },
          {
            id: crypto.randomUUID(),
            packageId: utbkPackageId,
            categoryId: pu.id,
            topic: 'Penalaran Kuantitatif',
            stem: 'Sebuah toko buku memberikan diskon $20\\%$ untuk buku seharga Rp100.000, kemudian memberikan diskon tambahan $10\\%$ dari harga setelah diskon pertama. Harga akhir yang harus dibayar pembeli adalah...',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Rp70.000', isCorrect: false },
              { label: 'B', text: 'Rp72.000', isCorrect: true },
              { label: 'C', text: 'Rp75.000', isCorrect: false },
              { label: 'D', text: 'Rp78.000', isCorrect: false },
              { label: 'E', text: 'Rp80.000', isCorrect: false },
            ],
            explanation:
              'Setelah diskon pertama $20\\%$: $\\text{Rp}100.000 \\times 0{,}8 = \\text{Rp}80.000$. Setelah diskon tambahan $10\\%$: $\\text{Rp}80.000 \\times 0{,}9 = \\text{Rp}72.000$.',
            createdAt: now + 21,
          },

          // PPU (2)
          {
            id: crypto.randomUUID(),
            packageId: utbkPackageId,
            categoryId: ppu.id,
            topic: 'Makna Kata & Imbuhan',
            stem: 'Dalam kalimat "Pemerintah mendorong akselerasi transisi energi terbarukan di sektor industri", kata "akselerasi" memiliki makna yang paling dekat dengan...',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Pembatasan', isCorrect: false },
              { label: 'B', text: 'Percepatan', isCorrect: true },
              { label: 'C', text: 'Penundaan', isCorrect: false },
              { label: 'D', text: 'Penyeragaman', isCorrect: false },
              { label: 'E', text: 'Pengalihan', isCorrect: false },
            ],
            explanation:
              'Menurut KBBI, akselerasi berarti proses mempercepat atau peningkatan kecepatan laju perubahan.',
            createdAt: now + 22,
          },
          {
            id: crypto.randomUUID(),
            packageId: utbkPackageId,
            categoryId: ppu.id,
            topic: 'Hubungan Antarkalimat',
            stem: 'Perhatikan kalimat berikut: "Pembangunan kota yang inklusif memastikan ruang publik mudah diakses oleh penyandang disabilitas, anak-anak, dan lansia." Makna kata "inklusif" dalam konteks tersebut adalah...',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Hanya diperuntukkan bagi kelompok masyarakat tertentu', isCorrect: false },
              { label: 'B', text: 'Terbuka dan merangkul kebutuhan seluruh lapisan masyarakat', isCorrect: true },
              { label: 'C', text: 'Berbiaya tinggi dan modern secara arsitektur', isCorrect: false },
              { label: 'D', text: 'Terpisah dari kawasan permukiman penduduk', isCorrect: false },
              { label: 'E', text: 'Bersifat sementara mengikuti tren pembangunan', isCorrect: false },
            ],
            explanation:
              'Inklusif berarti terbuka dan memasukkan/merangkul seluruh pihak tanpa mengecualikan kelompok rentan.',
            createdAt: now + 23,
          },

          // PBM (2)
          {
            id: crypto.randomUUID(),
            packageId: utbkPackageId,
            categoryId: pbm.id,
            topic: 'Ejaan (EYD V)',
            stem: 'Kalimat yang seluruh penulisan kata bakunya sesuai dengan EYD V adalah...',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Tim peneliti melakukan analisa resiko terhadap aktifitas tambang.', isCorrect: false },
              { label: 'B', text: 'Tim peneliti melakukan analisis risiko terhadap aktivitas tambang.', isCorrect: true },
              { label: 'C', text: 'Tim peneliti melakukan analisis resiko terhadap aktivitas tambang.', isCorrect: false },
              { label: 'D', text: 'Tim peneliti melakukan analisa risiko terhadap aktivitas tambang.', isCorrect: false },
              { label: 'E', text: 'Tim peneliti melakukan analisis risiko terhadap aktifitas tambang.', isCorrect: false },
            ],
            explanation:
              'Bentuk baku dalam KBBI dan EYD V adalah "analisis" (bukan analisa), "risiko" (bukan resiko), dan "aktivitas" (bukan aktifitas).',
            createdAt: now + 24,
          },
          {
            id: crypto.randomUUID(),
            packageId: utbkPackageId,
            categoryId: pbm.id,
            topic: 'Kalimat Efektif',
            stem: 'Manakah di antara kalimat berikut yang merupakan kalimat efektif?',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Bagi para siswa-siswi yang berminat harap segera mendaftarkan diri.', isCorrect: false },
              { label: 'B', text: 'Dalam rapat koordinasi tersebut membahas peningkatan mutu layanan publik.', isCorrect: false },
              { label: 'C', text: 'Rapat koordinasi membahas rencana peningkatan kualitas layanan perpustakaan daerah.', isCorrect: true },
              { label: 'D', text: 'Ia hanya membawa dua buah buku saja ke dalam ruang baca.', isCorrect: false },
              { label: 'E', text: 'Meskipun sudah lelah, tetapi panitia tetap menyelesaikan rekapitulasi data.', isCorrect: false },
            ],
            explanation:
              'Opsi C memiliki subjek dan predikat yang jelas serta bebas pleonasme (seperti "para siswa-siswi", "hanya ... saja") maupun konjungsi ganda ("meskipun ... tetapi").',
            createdAt: now + 25,
          },

          // PK (2)
          {
            id: crypto.randomUUID(),
            packageId: utbkPackageId,
            categoryId: pk.id,
            topic: 'Aljabar & Fungsi',
            stem: 'Diketahui fungsi $f(x) = 3x - 4$ dan $g(x) = x^2 + 1$. Nilai dari $(f \\circ g)(2)$ adalah...',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: '7', isCorrect: false },
              { label: 'B', text: '9', isCorrect: false },
              { label: 'C', text: '11', isCorrect: true },
              { label: 'D', text: '13', isCorrect: false },
              { label: 'E', text: '15', isCorrect: false },
            ],
            explanation:
              'Hitung $g(2) = 2^2 + 1 = 5$, lalu substitusikan ke $f(x)$: $f(5) = 3(5) - 4 = 11$.',
            createdAt: now + 26,
          },
          {
            id: crypto.randomUUID(),
            packageId: utbkPackageId,
            categoryId: pk.id,
            topic: 'Geometri & Sudut',
            stem: 'Luas sebuah persegi panjang adalah $48\\text{ cm}^2$. Jika panjangnya $2\\text{ cm}$ lebih panjang daripada lebarnya, keliling persegi panjang tersebut adalah...',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: '$24\\text{ cm}$', isCorrect: false },
              { label: 'B', text: '$26\\text{ cm}$', isCorrect: false },
              { label: 'C', text: '$28\\text{ cm}$', isCorrect: true },
              { label: 'D', text: '$30\\text{ cm}$', isCorrect: false },
              { label: 'E', text: '$32\\text{ cm}$', isCorrect: false },
            ],
            explanation:
              'Misal lebar $l$, maka panjang $p = l + 2$. Dari $l(l + 2) = 48$ diperoleh $l = 6\\text{ cm}$ dan $p = 8\\text{ cm}$, sehingga keliling $K = 2(6 + 8) = 28\\text{ cm}$.',
            createdAt: now + 27,
          },

          // LBI (2)
          {
            id: crypto.randomUUID(),
            packageId: utbkPackageId,
            categoryId: lbi.id,
            topic: 'Ide Pokok & Simpulan',
            stem: 'Bacalah teks singkat berikut:\n"Keterbatasan lahan pertanian di kota besar mendorong warga mengembangkan metode hidroponik vertikal di pekarangan rumah. Selain hemat air hingga 70%, metode ini memungkinkan panen sayuran segar sepanjang tahun tanpa bergantung pada kesuburan tanah."\nIde pokok paragraf tersebut adalah...',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Harga sayuran di kota besar selalu lebih mahal dibandingkan di desa', isCorrect: false },
              { label: 'B', text: 'Hidroponik vertikal menjadi solusi pemanfaatan lahan sempit di perkotaan', isCorrect: true },
              { label: 'C', text: 'Petani tradisional mulai meninggalkan metode pertanian berbasis tanah', isCorrect: false },
              { label: 'D', text: 'Penggunaan air bersih di perkotaan meningkat akibat berkebun', isCorrect: false },
              { label: 'E', text: 'Semua tanaman pangan pokok cocok dibudidayakan secara hidroponik', isCorrect: false },
            ],
            explanation:
              'Kalimat utama berada di awal paragraf yang menekankan pengembangan hidroponik vertikal sebagai solusi keterbatasan lahan di kota besar, didukung kalimat kedua sebagai penjelas manfaatnya.',
            createdAt: now + 28,
          },
          {
            id: crypto.randomUUID(),
            packageId: utbkPackageId,
            categoryId: lbi.id,
            topic: 'Inferensi Bacaan',
            stem: 'Bacalah kutipan berikut:\n"Satu rangkaian kereta komuter mampu mengangkut hingga 1.200 penumpang sekaligus, setara dengan sekitar 600 mobil pribadi di jalan raya. Peralihan komuter ke angkutan rel terbukti menurunkan kemacetan sekaligus emisi karbon per penumpang."\nSimpulan yang didukung teks tersebut adalah...',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Mobil pribadi menghasilkan emisi karbon lebih kecil per penumpang dibanding kereta', isCorrect: false },
              { label: 'B', text: 'Penggunaan angkutan rel lebih efisien dalam kapasitas ruang dan emisi dibanding kendaraan pribadi', isCorrect: true },
              { label: 'C', text: 'Kereta komuter tidak lagi membutuhkan subsidi pemerintah daerah', isCorrect: false },
              { label: 'D', text: 'Seluruh kota kecil di Indonesia wajib membangun jalur kereta bawah tanah', isCorrect: false },
              { label: 'E', text: 'Kemacetan hanya disebabkan oleh kendaraan angkutan barang', isCorrect: false },
            ],
            explanation:
              'Teks membandingkan efisiensi daya angkut satu rangkaian kereta dengan ratusan mobil pribadi beserta dampaknya terhadap kemacetan dan emisi per penumpang.',
            createdAt: now + 29,
          },

          // LBE (2)
          {
            id: crypto.randomUUID(),
            packageId: utbkPackageId,
            categoryId: lbe.id,
            topic: 'Main Idea & Purpose',
            stem: 'Read the short passage:\n"While digital collaboration tools have made remote work more flexible and reduced daily commuting stress, researchers note that employees often struggle to disconnect after working hours unless teams establish clear communication boundaries."\nWhat is the main idea of the passage?',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Remote work completely eliminates workplace productivity', isCorrect: false },
              { label: 'B', text: 'Commuting is healthier than working from home', isCorrect: false },
              { label: 'C', text: 'Remote work offers flexibility but requires clear boundaries to prevent overwork', isCorrect: true },
              { label: 'D', text: 'Digital collaboration tools are too expensive for small companies', isCorrect: false },
              { label: 'E', text: 'Employees prefer working late at night rather than during office hours', isCorrect: false },
            ],
            explanation:
              'The passage balances both sides: remote work increases flexibility and lowers commuting stress, yet clear communication boundaries are necessary so workers can disconnect.',
            createdAt: now + 30,
          },
          {
            id: crypto.randomUUID(),
            packageId: utbkPackageId,
            categoryId: lbe.id,
            topic: 'Vocabulary in Context',
            stem: 'Read the sentence:\n"Urban wetlands act as natural sponges, absorbing excess rainwater and mitigating flood damage during heavy monsoons."\nThe word "mitigating" is closest in meaning to...',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Worsening', isCorrect: false },
              { label: 'B', text: 'Measuring', isCorrect: false },
              { label: 'C', text: 'Reducing', isCorrect: true },
              { label: 'D', text: 'Predicting', isCorrect: false },
              { label: 'E', text: 'Ignoring', isCorrect: false },
            ],
            explanation:
              '"Mitigating" means making something less severe, harmful, or painful — closest in meaning to "reducing".',
            createdAt: now + 31,
          },

          // PM (2)
          {
            id: crypto.randomUUID(),
            packageId: utbkPackageId,
            categoryId: pm.id,
            topic: 'Peluang & Kombinatorika',
            stem: 'Di dalam sebuah kotak terdapat $4$ bola merah dan $6$ bola biru yang identik. Jika diambil $1$ bola secara acak, peluang terambilnya bola berwarna merah adalah...',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: '$0{,}25$', isCorrect: false },
              { label: 'B', text: '$0{,}40$', isCorrect: true },
              { label: 'C', text: '$0{,}50$', isCorrect: false },
              { label: 'D', text: '$0{,}60$', isCorrect: false },
              { label: 'E', text: '$0{,}67$', isCorrect: false },
            ],
            explanation:
              'Total bola $= 4 + 6 = 10$. Peluang terambil bola merah adalah $P = \\frac{4}{10} = 0{,}40$.',
            createdAt: now + 32,
          },
          {
            id: crypto.randomUUID(),
            packageId: utbkPackageId,
            categoryId: pm.id,
            topic: 'Data & Grafik',
            stem: 'Rata-rata nilai ujian matematika $4$ orang siswa adalah $80$. Setelah $1$ siswa baru bergabung, rata-rata nilai kelima siswa tersebut menjadi $82$. Nilai ujian siswa baru tersebut adalah...',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: '84', isCorrect: false },
              { label: 'B', text: '86', isCorrect: false },
              { label: 'C', text: '88', isCorrect: false },
              { label: 'D', text: '90', isCorrect: true },
              { label: 'E', text: '92', isCorrect: false },
            ],
            explanation:
              'Jumlah nilai awal $= 4 \\times 80 = 320$. Jumlah nilai setelah siswa baru bergabung $= 5 \\times 82 = 410$. Nilai siswa baru $= 410 - 320 = 90$.',
            createdAt: now + 33,
          },
        ];

        const utbkPackage: ExamPackage = {
          id: utbkPackageId,
          examGroupId: utbkGroup.id,
          title: 'Tryout UTBK-SNBT Demo (TPS & Literasi)',
          description:
            'Paket latihan UTBK-SNBT terbaru mencakup 7 subtes resmi: TPS (PU, PPU, PBM, PK) dan Tes Literasi (LBI, LBE, PM) tanpa pengurangan nilai salah, dilengkapi estimasi skor skala 200–1000.',
          defaultDurationMinutes: 20,
          cumulativePassingGrade: null,
          categoryRules: [
            { categoryId: pu.id, categoryCode: pu.code, categoryName: pu.name, passingGrade: null, questionCount: 2 },
            { categoryId: ppu.id, categoryCode: ppu.code, categoryName: ppu.name, passingGrade: null, questionCount: 2 },
            { categoryId: pbm.id, categoryCode: pbm.code, categoryName: pbm.name, passingGrade: null, questionCount: 2 },
            { categoryId: pk.id, categoryCode: pk.code, categoryName: pk.name, passingGrade: null, questionCount: 2 },
            { categoryId: lbi.id, categoryCode: lbi.code, categoryName: lbi.name, passingGrade: null, questionCount: 2 },
            { categoryId: lbe.id, categoryCode: lbe.code, categoryName: lbe.name, passingGrade: null, questionCount: 2 },
            { categoryId: pm.id, categoryCode: pm.code, categoryName: pm.name, passingGrade: null, questionCount: 2 },
          ],
          sourceFormat: 'DEMO',
          isDemo: true,
          createdAt: now + 100,
        };

        await db.packages.add(utbkPackage);
        await db.questions.bulkAdd(utbkQuestions);
        addedCount = utbkQuestions.length;
      }
    );
    packagesCreated += 1;
    questionsCreated += addedCount;
    loadedKeys.push('utbk-snbt');
    await waitMs(stepDelayMs);
    options?.onStepComplete?.('utbk-snbt', addedCount);
  }

  // 3. CPNS SKB Demo Package (Teknologi Informasi / Pranata Komputer & Administrasi / Manajemen ASN)
  if (needCpnsSkb) {
    options?.onStepStart?.('cpns-skb');
    let addedCount = 0;
    await db.transaction(
      'rw',
      [db.examGroups, db.categories, db.packages, db.questions],
      async () => {
        const skbGroup = await categoryRepo.findOrCreateExamGroup(
          'CPNS SKB',
          'Seleksi Kompetensi Bidang CPNS 2026 (bobot benar +5, salah/kosong 0) mencakup Teknologi Informasi / Pranata Komputer dan Administrasi & Manajemen ASN.'
        );

        const skbTi = await categoryRepo.findOrCreateCategory({
          examGroupId: skbGroup.id,
          code: 'SKB-TI',
          name: 'Teknologi Informasi / Pranata Komputer',
          defaultScoringType: 'STANDARD',
          defaultCorrectScore: 5,
          defaultWrongScore: 0,
          defaultPassingGrade: null,
        });

        const skbAsn = await categoryRepo.findOrCreateCategory({
          examGroupId: skbGroup.id,
          code: 'SKB-ASN',
          name: 'Administrasi & Manajemen ASN',
          defaultScoringType: 'STANDARD',
          defaultCorrectScore: 5,
          defaultWrongScore: 0,
          defaultPassingGrade: null,
        });

        const skbPackageId = crypto.randomUUID();
        const skbQuestions: Question[] = [
          // SKB-TI (6)
          {
            id: crypto.randomUUID(),
            packageId: skbPackageId,
            categoryId: skbTi.id,
            topic: 'Basis Data & SQL',
            stem: 'Dalam bahasa SQL, klausa yang digunakan untuk menyaring hasil fungsi agregasi (seperti COUNT atau SUM) setelah proses pengelompokan GROUP BY adalah...',
            scoringType: 'STANDARD',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'WHERE', isCorrect: false },
              { label: 'B', text: 'HAVING', isCorrect: true },
              { label: 'C', text: 'ORDER BY', isCorrect: false },
              { label: 'D', text: 'DISTINCT', isCorrect: false },
              { label: 'E', text: 'LIMIT', isCorrect: false },
            ],
            explanation:
              'Klausa WHERE menyaring baris sebelum pengelompokan, sedangkan HAVING menyaring kelompok berdasarkan hasil fungsi agregasi setelah GROUP BY.',
            createdAt: now + 40,
          },
          {
            id: crypto.randomUUID(),
            packageId: skbPackageId,
            categoryId: skbTi.id,
            topic: 'Jaringan Komputer & Protokol',
            stem: 'Nomor port baku (default) yang digunakan oleh protokol HTTPS untuk komunikasi web terenkripsi TLS/SSL adalah...',
            scoringType: 'STANDARD',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: '22', isCorrect: false },
              { label: 'B', text: '53', isCorrect: false },
              { label: 'C', text: '80', isCorrect: false },
              { label: 'D', text: '443', isCorrect: true },
              { label: 'E', text: '3306', isCorrect: false },
            ],
            explanation:
              'Port 443 adalah port default HTTPS, sedangkan 22 (SSH), 53 (DNS), 80 (HTTP), dan 3306 (MySQL).',
            createdAt: now + 41,
          },
          {
            id: crypto.randomUUID(),
            packageId: skbPackageId,
            categoryId: skbTi.id,
            topic: 'Struktur Data & Algoritma',
            stem: 'Kompleksitas waktu kasus terburuk (worst-case time complexity) dari algoritma pencarian biner (Binary Search) pada array terurut berisi $n$ elemen adalah...',
            scoringType: 'STANDARD',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: '$O(1)$', isCorrect: false },
              { label: 'B', text: '$O(\\log n)$', isCorrect: true },
              { label: 'C', text: '$O(n)$', isCorrect: false },
              { label: 'D', text: '$O(n \\log n)$', isCorrect: false },
              { label: 'E', text: '$O(n^2)$', isCorrect: false },
            ],
            explanation:
              'Binary Search membagi ruang pencarian menjadi dua di setiap langkah sehingga jumlah langkah maksimumnya logaritmik: $O(\\log n)$.',
            createdAt: now + 42,
          },
          {
            id: crypto.randomUUID(),
            packageId: skbPackageId,
            categoryId: skbTi.id,
            topic: 'Keamanan Informasi & OWASP',
            stem: 'Langkah mitigasi paling efektif di lapisan kode aplikasi untuk mencegah kerentanan SQL Injection adalah...',
            scoringType: 'STANDARD',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Menyembunyikan nama tabel pada pesan error browser saja', isCorrect: false },
              { label: 'B', text: 'Menggunakan parameterized queries (prepared statements)', isCorrect: true },
              { label: 'C', text: 'Mengganti protokol HTTP menjadi FTP', isCorrect: false },
              { label: 'D', text: 'Menonaktifkan seluruh indeks basis data', isCorrect: false },
              { label: 'E', text: 'Menyimpan kata sandi dalam bentuk teks biasa', isCorrect: false },
            ],
            explanation:
              'Parameterized queries / prepared statements memisahkan struktur perintah SQL dari data parameter sehingga input berbahaya tidak dieksekusi sebagai sintaks SQL.',
            createdAt: now + 43,
          },
          {
            id: crypto.randomUUID(),
            packageId: skbPackageId,
            categoryId: skbTi.id,
            topic: 'Rekayasa Perangkat Lunak & API',
            stem: 'Pada perancangan RESTful API, kode status HTTP yang paling tepat dikembalikan server ketika permintaan POST berhasil membuat resource baru adalah...',
            scoringType: 'STANDARD',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: '201 Created', isCorrect: true },
              { label: 'B', text: '204 No Content', isCorrect: false },
              { label: 'C', text: '301 Moved Permanently', isCorrect: false },
              { label: 'D', text: '400 Bad Request', isCorrect: false },
              { label: 'E', text: '403 Forbidden', isCorrect: false },
            ],
            explanation:
              'Status 201 Created menandakan bahwa permintaan berhasil dan menghasilkan satu atau lebih resource baru di server.',
            createdAt: now + 44,
          },
          {
            id: crypto.randomUUID(),
            packageId: skbPackageId,
            categoryId: skbTi.id,
            topic: 'Basis Data & SQL',
            stem: 'Dalam normalisasi basis data relasional, sebuah tabel dinyatakan memenuhi Bentuk Normal Kedua (2NF) apabila sudah memenuhi 1NF dan...',
            scoringType: 'STANDARD',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Memiliki minimal tiga foreign key di setiap tabel', isCorrect: false },
              { label: 'B', text: 'Tidak ada ketergantungan parsial atribut non-kunci terhadap sebagian primary key komposit', isCorrect: true },
              { label: 'C', text: 'Semua kolom bernilai numerik dan wajib unik', isCorrect: false },
              { label: 'D', text: 'Seluruh data digabungkan ke dalam satu tabel besar', isCorrect: false },
              { label: 'E', text: 'Tidak menggunakan primary key sama sekali', isCorrect: false },
            ],
            explanation:
              'Syarat 2NF adalah sudah 1NF dan setiap atribut bukan kunci bergantung penuh (fully functionally dependent) pada keseluruhan primary key, bukan sebagian saja.',
            createdAt: now + 45,
          },

          // SKB-ASN (6)
          {
            id: crypto.randomUUID(),
            packageId: skbPackageId,
            categoryId: skbAsn.id,
            topic: 'UU ASN & Sistem Merit',
            stem: 'Sesuai UU Nomor 20 Tahun 2023 tentang Aparatur Sipil Negara, penyelenggaraan Sistem Merit dalam manajemen ASN didasarkan pada...',
            scoringType: 'STANDARD',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Senioritas masa kerja dan kedekatan struktural semata', isCorrect: false },
              { label: 'B', text: 'Kualifikasi, kompetensi, dan kinerja secara adil dan wajar tanpa diskriminasi', isCorrect: true },
              { label: 'C', text: 'Domisili asal dan kesamaan latar belakang organisasi', isCorrect: false },
              { label: 'D', text: 'Rekomendasi informal dari pimpinan unit kerja', isCorrect: false },
              { label: 'E', text: 'Rotasi berkala tanpa memperhatikan kesesuaian jabatan', isCorrect: false },
            ],
            explanation:
              'Sistem Merit adalah kebijakan dan manajemen ASN yang berdasarkan pada kualifikasi, kompetensi, dan kinerja secara adil dan wajar tanpa diskriminasi.',
            createdAt: now + 46,
          },
          {
            id: crypto.randomUUID(),
            packageId: skbPackageId,
            categoryId: skbAsn.id,
            topic: 'Core Values BerAKHLAK',
            stem: 'Nilai dasar (Core Values) ASN "BerAKHLAK" terdiri atas Berorientasi Pelayanan, Akuntabel, Kompeten, Harmonis, Loyal, Adaptif, dan...',
            scoringType: 'STANDARD',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Konsisten', isCorrect: false },
              { label: 'B', text: 'Kreatif', isCorrect: false },
              { label: 'C', text: 'Kolaboratif', isCorrect: true },
              { label: 'D', text: 'Komunikatif', isCorrect: false },
              { label: 'E', text: 'Kredibel', isCorrect: false },
            ],
            explanation:
              'Huruf K terakhir pada akronim BerAKHLAK adalah Kolaboratif (membangun kerja sama yang sinergis lintas pihak).',
            createdAt: now + 47,
          },
          {
            id: crypto.randomUUID(),
            packageId: skbPackageId,
            categoryId: skbAsn.id,
            topic: 'Pelayanan Publik',
            stem: 'Menurut UU Nomor 25 Tahun 2009 tentang Pelayanan Publik, komponen standar pelayanan yang wajib disusun dan dipublikasikan oleh penyelenggara layanan mencakup...',
            scoringType: 'STANDARD',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Persyaratan, prosedur, jangka waktu penyelesaian, biaya/tarif, produk layanan, dan penanganan pengaduan', isCorrect: true },
              { label: 'B', text: 'Daftar riwayat hidup seluruh pegawai beserta gaji pokoknya', isCorrect: false },
              { label: 'C', text: 'Rencana mutasi internal antarbidang dalam lima tahun ke depan', isCorrect: false },
              { label: 'D', text: 'Dokumen rahasia audit internal instansi pemerintah', isCorrect: false },
              { label: 'E', text: 'Opini pribadi pelaksana layanan terhadap pemohon', isCorrect: false },
            ],
            explanation:
              'Pasal 21 UU 25/2009 menetapkan komponen standar pelayanan publik, termasuk persyaratan, sistem/mekanisme/prosedur, jangka waktu, biaya/tarif, produk layanan, serta penanganan pengaduan.',
            createdAt: now + 48,
          },
          {
            id: crypto.randomUUID(),
            packageId: skbPackageId,
            categoryId: skbAsn.id,
            topic: 'SPBE & Transformasi Digital',
            stem: 'Tujuan utama penerapan Sistem Pemerintahan Berbasis Elektronik (SPBE) sebagaimana diatur dalam Perpres Nomor 95 Tahun 2018 adalah...',
            scoringType: 'STANDARD',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Menghapus seluruh layanan tatap muka di kantor pemerintah', isCorrect: false },
              { label: 'B', text: 'Mewujudkan tata kelola pemerintahan yang bersih, efektif, transparan, akuntabel, serta pelayanan publik yang berkualitas', isCorrect: true },
              { label: 'C', text: 'Mewajibkan setiap unit membangun aplikasi terpisah tanpa integrasi data', isCorrect: false },
              { label: 'D', text: 'Mengganti seluruh peraturan perundang-undangan menjadi kontrak elektronik', isCorrect: false },
              { label: 'E', text: 'Membatasi keterbukaan informasi publik hanya untuk pejabat struktural', isCorrect: false },
            ],
            explanation:
              'Perpres 95/2018 menetapkan SPBE untuk mewujudkan tata kelola pemerintahan yang bersih, efektif, transparan, dan akuntabel serta pelayanan publik yang berkualitas dan terpercaya.',
            createdAt: now + 49,
          },
          {
            id: crypto.randomUUID(),
            packageId: skbPackageId,
            categoryId: skbAsn.id,
            topic: 'Tata Naskah & Administrasi Perkantoran',
            stem: 'Dalam manajemen kearsipan perkantoran, sistem penyimpanan dan penemuan kembali arsip yang dikelompokkan berdasarkan pokok masalah atau isi surat disebut sistem...',
            scoringType: 'STANDARD',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Abjad (Alphabetical Filing)', isCorrect: false },
              { label: 'B', text: 'Kronologis (Chronological Filing)', isCorrect: false },
              { label: 'C', text: 'Wilayah (Geographical Filing)', isCorrect: false },
              { label: 'D', text: 'Subjek / Perihal (Subject Filing)', isCorrect: true },
              { label: 'E', text: 'Nomor Urut (Numerical Filing)', isCorrect: false },
            ],
            explanation:
              'Sistem Subjek (Subject Filing) mengklasifikasikan arsip berdasarkan pokok masalah atau isi surat sehingga arsip dengan topik yang sama berada dalam satu berkas.',
            createdAt: now + 50,
          },
          {
            id: crypto.randomUUID(),
            packageId: skbPackageId,
            categoryId: skbAsn.id,
            topic: 'Disiplin & Kode Etik PNS',
            stem: 'Peraturan Pemerintah yang menjadi landasan hukum utama mengenai Disiplin Pegawai Negeri Sipil (menggantikan PP Nomor 53 Tahun 2010) adalah...',
            scoringType: 'STANDARD',
            correctScore: 5,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'PP Nomor 11 Tahun 2017', isCorrect: false },
              { label: 'B', text: 'PP Nomor 49 Tahun 2018', isCorrect: false },
              { label: 'C', text: 'PP Nomor 94 Tahun 2021', isCorrect: true },
              { label: 'D', text: 'PP Nomor 30 Tahun 2019', isCorrect: false },
              { label: 'E', text: 'PP Nomor 17 Tahun 2020', isCorrect: false },
            ],
            explanation:
              'PP Nomor 94 Tahun 2021 mengatur secara khusus kewajiban, larangan, serta tingkat dan jenis hukuman disiplin PNS.',
            createdAt: now + 51,
          },
        ];

        const skbPackage: ExamPackage = {
          id: skbPackageId,
          examGroupId: skbGroup.id,
          title: 'Tryout SKB CPNS Demo (TI & Manajemen ASN)',
          description:
            'Simulasi Seleksi Kompetensi Bidang (SKB) CPNS mencakup bidang Teknologi Informasi / Pranata Komputer dan Administrasi & Manajemen ASN dengan bobot +5/0 (selaras KepmenPANRB 674/2026).',
          defaultDurationMinutes: 20,
          cumulativePassingGrade: null,
          categoryRules: [
            { categoryId: skbTi.id, categoryCode: skbTi.code, categoryName: skbTi.name, passingGrade: null, questionCount: 6 },
            { categoryId: skbAsn.id, categoryCode: skbAsn.code, categoryName: skbAsn.name, passingGrade: null, questionCount: 6 },
          ],
          sourceFormat: 'DEMO',
          isDemo: true,
          createdAt: now + 200,
        };

        await db.packages.add(skbPackage);
        await db.questions.bulkAdd(skbQuestions);
        addedCount = skbQuestions.length;
      }
    );
    packagesCreated += 1;
    questionsCreated += addedCount;
    loadedKeys.push('cpns-skb');
    await waitMs(stepDelayMs);
    options?.onStepComplete?.('cpns-skb', addedCount);
  }

  // 4. Tes IQ Demo Package (Logika & Verbal, Deret Numerik, Pola Spasial/Figural dengan SVG)
  if (needTesIq) {
    options?.onStepStart?.('tes-iq');
    let addedCount = 0;
    await db.transaction(
      'rw',
      [db.examGroups, db.categories, db.packages, db.questions],
      async () => {
        const iqGroup = await categoryRepo.findOrCreateExamGroup(
          'Tes IQ',
          'Simulasi tes kecerdasan meliputi penalaran logika & verbal, deret numerik, dan pola spasial/figural dengan estimasi skor IQ.'
        );

        const iqLog = await categoryRepo.findOrCreateCategory({
          examGroupId: iqGroup.id,
          code: 'IQ-LOG',
          name: 'Logika & Verbal',
          defaultScoringType: 'STANDARD',
          defaultCorrectScore: 1,
          defaultWrongScore: 0,
          defaultPassingGrade: null,
        });

        const iqNum = await categoryRepo.findOrCreateCategory({
          examGroupId: iqGroup.id,
          code: 'IQ-NUM',
          name: 'Deret & Numerik',
          defaultScoringType: 'STANDARD',
          defaultCorrectScore: 1,
          defaultWrongScore: 0,
          defaultPassingGrade: null,
        });

        const iqFig = await categoryRepo.findOrCreateCategory({
          examGroupId: iqGroup.id,
          code: 'IQ-FIG',
          name: 'Pola Spasial & Figural',
          defaultScoringType: 'STANDARD',
          defaultCorrectScore: 1,
          defaultWrongScore: 0,
          defaultPassingGrade: null,
        });

        const iqPackageId = crypto.randomUUID();
        const iqQuestions: Question[] = [
          // IQ-LOG (4)
          {
            id: crypto.randomUUID(),
            packageId: iqPackageId,
            categoryId: iqLog.id,
            topic: 'Analogi Verbal',
            stem: 'KOMPAS : ARAH = TERMOMETER : ...',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Kecepatan', isCorrect: false },
              { label: 'B', text: 'Suhu', isCorrect: true },
              { label: 'C', text: 'Tekanan', isCorrect: false },
              { label: 'D', text: 'Waktu', isCorrect: false },
              { label: 'E', text: 'Berat', isCorrect: false },
            ],
            explanation:
              'Kompas adalah alat untuk menunjukkan arah, sebagaimana termometer adalah alat untuk mengukur suhu.',
            createdAt: now + 60,
          },
          {
            id: crypto.randomUUID(),
            packageId: iqPackageId,
            categoryId: iqLog.id,
            topic: 'Silogisme Logis',
            stem: 'Jika hujan turun, maka halaman rumah menjadi basah. Pagi ini halaman rumah dalam keadaan kering. Kesimpulan yang paling pasti benar adalah...',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Pagi ini hujan turun sangat rintik', isCorrect: false },
              { label: 'B', text: 'Pagi ini tidak turun hujan', isCorrect: true },
              { label: 'C', text: 'Cuaca pagi ini pasti sangat panas', isCorrect: false },
              { label: 'D', text: 'Halaman rumah baru saja disapu', isCorrect: false },
              { label: 'E', text: 'Besok pagi pasti akan turun hujan', isCorrect: false },
            ],
            explanation:
              'Berdasarkan aturan Modus Tollens ($P \\Rightarrow Q$, $\\neg Q$, maka $\\neg P$): karena halaman tidak basah, maka pasti tidak turun hujan.',
            createdAt: now + 61,
          },
          {
            id: crypto.randomUUID(),
            packageId: iqPackageId,
            categoryId: iqLog.id,
            topic: 'Penalaran Analitis',
            stem: 'Lima pelari (A, B, C, D, dan E) mencapai garis finis secara berurutan tanpa seri. A finis tepat sebelum B. C finis di posisi terakhir. D finis sebelum A, tetapi setelah E. Siapakah yang finis di posisi pertama?',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'A', isCorrect: false },
              { label: 'B', text: 'B', isCorrect: false },
              { label: 'C', text: 'C', isCorrect: false },
              { label: 'D', text: 'D', isCorrect: false },
              { label: 'E', text: 'E', isCorrect: true },
            ],
            explanation:
              'Urutan dari pertama hingga terakhir adalah E → D → A → B → C. Jadi pelari pertama adalah E.',
            createdAt: now + 62,
          },
          {
            id: crypto.randomUUID(),
            packageId: iqPackageId,
            categoryId: iqLog.id,
            topic: 'Deduksi Pernyataan',
            stem: 'Manakah di antara pilihan berikut yang TIDAK termasuk dalam kelompok yang sama dengan keempat lainnya?',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Persegi', isCorrect: false },
              { label: 'B', text: 'Segitiga', isCorrect: false },
              { label: 'C', text: 'Lingkaran', isCorrect: false },
              { label: 'D', text: 'Kubus', isCorrect: true },
              { label: 'E', text: 'Trapesium', isCorrect: false },
            ],
            explanation:
              'Persegi, segitiga, lingkaran, dan trapesium adalah bangun datar dua dimensi (2D), sedangkan kubus adalah bangun ruang tiga dimensi (3D).',
            createdAt: now + 63,
          },

          // IQ-NUM (4)
          {
            id: crypto.randomUUID(),
            packageId: iqPackageId,
            categoryId: iqNum.id,
            topic: 'Deret Bertingkat',
            stem: 'Angka yang tepat untuk melanjutkan deret $3,\\; 6,\\; 11,\\; 18,\\; 27,\\; \\dots$ adalah...',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: '34', isCorrect: false },
              { label: 'B', text: '36', isCorrect: false },
              { label: 'C', text: '38', isCorrect: true },
              { label: 'D', text: '40', isCorrect: false },
              { label: 'E', text: '42', isCorrect: false },
            ],
            explanation:
              'Selisih antar suku membentuk pola bilangan ganjil: $+3, +5, +7, +9$, sehingga selisih berikutnya $+11$: $27 + 11 = 38$.',
            createdAt: now + 64,
          },
          {
            id: crypto.randomUUID(),
            packageId: iqPackageId,
            categoryId: iqNum.id,
            topic: 'Deret Aritmetika',
            stem: 'Angka selanjutnya pada pola $2,\\; 4,\\; 8,\\; 14,\\; 22,\\; 32,\\; \\dots$ adalah...',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: '40', isCorrect: false },
              { label: 'B', text: '42', isCorrect: false },
              { label: 'C', text: '44', isCorrect: true },
              { label: 'D', text: '46', isCorrect: false },
              { label: 'E', text: '48', isCorrect: false },
            ],
            explanation:
              'Selisih bertambah 2 secara konsisten ($+2, +4, +6, +8, +10$), sehingga berikutnya $+12$: $32 + 12 = 44$.',
            createdAt: now + 65,
          },
          {
            id: crypto.randomUUID(),
            packageId: iqPackageId,
            categoryId: iqNum.id,
            topic: 'Logika Bilangan',
            stem: 'Bilangan yang tepat untuk melengkapi deret $1,\\; 1,\\; 2,\\; 3,\\; 5,\\; 8,\\; 13,\\; \\dots$ adalah...',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: '18', isCorrect: false },
              { label: 'B', text: '19', isCorrect: false },
              { label: 'C', text: '20', isCorrect: false },
              { label: 'D', text: '21', isCorrect: true },
              { label: 'E', text: '24', isCorrect: false },
            ],
            explanation:
              'Ini adalah deret Fibonacci di mana setiap suku merupakan jumlah dua suku sebelumnya: $8 + 13 = 21$.',
            createdAt: now + 66,
          },
          {
            id: crypto.randomUUID(),
            packageId: iqPackageId,
            categoryId: iqNum.id,
            topic: 'Pola Matriks Angka',
            stem: 'Perhatikan pola pasangan bilangan berikut:\nBaris 1: $(4,\\; 6) \\rightarrow 20$\nBaris 2: $(5,\\; 7) \\rightarrow 24$\nBaris 3: $(6,\\; 9) \\rightarrow \\dots$\nBilangan yang tepat untuk mengisi titik-titik pada Baris 3 adalah...',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: '26', isCorrect: false },
              { label: 'B', text: '28', isCorrect: false },
              { label: 'C', text: '30', isCorrect: true },
              { label: 'D', text: '32', isCorrect: false },
              { label: 'E', text: '36', isCorrect: false },
            ],
            explanation:
              'Pola operasi tiap baris adalah $2 \\times (a + b)$: $2(4 + 6) = 20$ dan $2(5 + 7) = 24$, sehingga $2(6 + 9) = 30$.',
            createdAt: now + 67,
          },

          // IQ-FIG (4 — 2 with inline SVG diagrams!)
          {
            id: crypto.randomUUID(),
            packageId: iqPackageId,
            categoryId: iqFig.id,
            topic: 'Matriks Pola 3x3',
            stem: 'Perhatikan matriks pola $3 \\times 3$ berikut. Bentuk dan warna yang tepat untuk mengisi kotak bertanda tanya (?) adalah...',
            imageUrl: IQ_MATRIX_3X3_SVG,
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Lingkaran oranye', imageUrl: IQ_OPT_CIRCLE_ORANGE, isCorrect: false },
              { label: 'B', text: 'Persegi oranye', imageUrl: IQ_OPT_SQUARE_ORANGE, isCorrect: true },
              { label: 'C', text: 'Persegi biru', imageUrl: IQ_OPT_SQUARE_BLUE, isCorrect: false },
              { label: 'D', text: 'Segitiga oranye', imageUrl: IQ_OPT_TRIANGLE_ORANGE, isCorrect: false },
              { label: 'E', text: 'Persegi hijau', imageUrl: IQ_OPT_SQUARE_GREEN, isCorrect: false },
            ],
            explanation:
              'Setiap baris memiliki satu warna konsisten (Baris 3 = oranye) dan memuat ketiga bentuk tepat sekali (lingkaran, persegi, segitiga). Karena Baris 3 sudah memiliki segitiga dan lingkaran, kotak (?) adalah persegi berwarna oranye.',
            createdAt: now + 68,
          },
          {
            id: crypto.randomUUID(),
            packageId: iqPackageId,
            categoryId: iqFig.id,
            topic: 'Rotasi & Pencerminan',
            stem: 'Perhatikan perubahan pola dari kotak (A) ke (B), lalu terapkan aturan transformasi yang sama dari kotak (C) ke (D). Gambar yang paling tepat untuk mengisi kotak (D) adalah...',
            imageUrl: IQ_ROTATION_COUNT_SVG,
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Panah menghadap ke kanan dengan 3 kotak hijau', isCorrect: false },
              { label: 'B', text: 'Panah menghadap ke kiri dengan 2 kotak hijau', isCorrect: false },
              { label: 'C', text: 'Panah menghadap ke kiri dengan 3 kotak hijau', isCorrect: true },
              { label: 'D', text: 'Panah menghadap ke atas dengan 3 kotak hijau', isCorrect: false },
              { label: 'E', text: 'Panah menghadap ke kiri dengan 4 kotak hijau', isCorrect: false },
            ],
            explanation:
              'Dari (A) ke (B), bentuk utama berotasi $180^\\circ$ (atas → bawah) dan jumlah elemen di bawahnya bertambah $1$ ($1 \\rightarrow 2$). Maka panah kanan dirotasi $180^\\circ$ menjadi panah kiri, dan $2$ kotak bertambah menjadi $3$ kotak hijau.',
            createdAt: now + 69,
          },
          {
            id: crypto.randomUUID(),
            packageId: iqPackageId,
            categoryId: iqFig.id,
            topic: 'Spasial & Kubus',
            stem: 'Sebuah kubus kayu padat berukuran $3 \\times 3 \\times 3$ dicat seluruh permukaan luarnya berwarna biru, lalu dipotong menjadi $27$ kubus satuan berukuran $1 \\times 1 \\times 1$. Banyaknya kubus satuan yang tidak terkena cat sama sekali adalah...',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: '0', isCorrect: false },
              { label: 'B', text: '1', isCorrect: true },
              { label: 'C', text: '4', isCorrect: false },
              { label: 'D', text: '6', isCorrect: false },
              { label: 'E', text: '8', isCorrect: false },
            ],
            explanation:
              'Kubus yang tidak terkena cat berada tepat di bagian inti dalam: $(n - 2)^3 = (3 - 2)^3 = 1^3 = 1$ kubus satuan.',
            createdAt: now + 70,
          },
          {
            id: crypto.randomUUID(),
            packageId: iqPackageId,
            categoryId: iqFig.id,
            topic: 'Rotasi & Pencerminan',
            stem: 'Seseorang mula-mula menghadap ke arah Utara. Ia berputar $90^\\circ$ searah jarum jam, lalu berputar $180^\\circ$, kemudian berputar $90^\\circ$ berlawanan arah jarum jam. Arah hadap orang tersebut sekarang adalah...',
            scoringType: 'STANDARD',
            correctScore: 1,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Utara', isCorrect: false },
              { label: 'B', text: 'Timur', isCorrect: false },
              { label: 'C', text: 'Selatan', isCorrect: true },
              { label: 'D', text: 'Barat', isCorrect: false },
              { label: 'E', text: 'Timur Laut', isCorrect: false },
            ],
            explanation:
              'Utara $+ 90^\\circ$ (searah jarum jam) → Timur; $+ 180^\\circ$ → Barat; $- 90^\\circ$ (berlawanan jarum jam) → Selatan.',
            createdAt: now + 71,
          },
        ];

        const iqPackage: ExamPackage = {
          id: iqPackageId,
          examGroupId: iqGroup.id,
          title: 'Simulasi Tes IQ Demo (Logika, Numerik & Figural)',
          description:
            'Paket simulasi Tes IQ terdiri dari Logika & Verbal, Deret Numerik, dan Pola Spasial/Figural (dilengkapi matriks gambar SVG) dengan estimasi skor IQ dan klasifikasi di halaman hasil.',
          defaultDurationMinutes: 15,
          cumulativePassingGrade: null,
          categoryRules: [
            { categoryId: iqLog.id, categoryCode: iqLog.code, categoryName: iqLog.name, passingGrade: null, questionCount: 4 },
            { categoryId: iqNum.id, categoryCode: iqNum.code, categoryName: iqNum.name, passingGrade: null, questionCount: 4 },
            { categoryId: iqFig.id, categoryCode: iqFig.code, categoryName: iqFig.name, passingGrade: null, questionCount: 4 },
          ],
          sourceFormat: 'DEMO',
          isDemo: true,
          createdAt: now + 300,
        };

        await db.packages.add(iqPackage);
        await db.questions.bulkAdd(iqQuestions);
        addedCount = iqQuestions.length;
      }
    );
    packagesCreated += 1;
    questionsCreated += addedCount;
    loadedKeys.push('tes-iq');
    await waitMs(stepDelayMs);
    options?.onStepComplete?.('tes-iq', addedCount);
  }

  options?.onFinalizing?.();
  await requestPersistentStorage();
  await waitMs(stepDelayMs > 0 ? Math.min(220, stepDelayMs) : 0);

  return { packagesCreated, questionsCreated, alreadyExists: false, loadedKeys };
}
