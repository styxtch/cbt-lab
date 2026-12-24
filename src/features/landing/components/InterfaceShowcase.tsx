import { useState } from 'react';
import {
  CheckCircle2,
  ChevronsRight,
  Clock,
  List,
  LogOut,
  Maximize2,
  Save,
  Upload,
  X,
} from 'lucide-react';
import { ProgressBar } from '../../../components/ui/ProgressBar';
import { RichMathText } from '../../../components/ui/RichMathText';
import { Reveal } from './Reveal';

type PreviewTabKey = 'exam' | 'dashboard' | 'scorecard' | 'bank';
type ExamViewSubMode = 'bkn' | 'modern';

const TABS: {
  key: PreviewTabKey;
  label: string;
  url: string;
  caption: string;
}[] = [
  {
    key: 'exam',
    label: '1. Ruang Ujian & BKN CAT',
    url: 'cbt-lab.app/exam/cpns-skd-2026',
    caption:
      'Mode BKN CAT autentik & Mode Modern dengan navigasi grid, tanda ragu-ragu, dan auto-save instan.',
  },
  {
    key: 'dashboard',
    label: '2. Dashboard & Tren Nilai',
    url: 'cbt-lab.app/dashboard',
    caption:
      'Ringkasan progres belajar, statistik cepat, sesi aktif, dan grafik tren perkembangan nilai.',
  },
  {
    key: 'scorecard',
    label: '3. Scorecard & Analitik',
    url: 'cbt-lab.app/history/session-042',
    caption:
      'Evaluasi kelulusan passing grade per subtes, analitik per sub-materi/kisi-kisi, dan review pembahasan.',
  },
  {
    key: 'bank',
    label: '4. Bank Soal & Import ZIP',
    url: 'cbt-lab.app/bank-soal/import',
    caption:
      'Import massal Excel/CSV/JSON/ZIP beserta gambar lokal, validasi Zod otomatis, dan dukungan rumus LaTeX.',
  },
];

const TREND_POINTS = [
  { label: 'TO 1', score: 372, x: 36, y: 112 },
  { label: 'TO 2', score: 386, x: 142, y: 98 },
  { label: 'TO 3', score: 398, x: 248, y: 82 },
  { label: 'TO 4', score: 407, x: 354, y: 68 },
  { label: 'TO 5', score: 416, x: 460, y: 52 },
  { label: 'TO 6', score: 426, x: 564, y: 30 },
];

const BKN_OPTIONS = [
  {
    key: 'A',
    text: 'Menunda pelaporan hingga proyek selesai agar tidak mengganggu jadwal',
  },
  {
    key: 'B',
    text: 'Melaporkan secara objektif melalui kanal pengawasan internal sesuai prosedur',
  },
  {
    key: 'C',
    text: 'Membiarkan tim lain menangani agar terhindar dari gesekan pribadi',
  },
] as const;

const MODERN_OPTIONS = [
  { key: 'A', text: '2 jam 15 menit' },
  { key: 'B', text: '2 jam 24 menit' },
  { key: 'C', text: '2 jam 30 menit' },
  { key: 'D', text: '3 jam 00 menit' },
] as const;

export function InterfaceShowcase() {
  const [activeTab, setActiveTab] = useState<PreviewTabKey>('exam');
  const [examMode, setExamMode] = useState<ExamViewSubMode>('bkn');
  const [bknDraft, setBknDraft] = useState<string | null>('B');
  const [bknSaved, setBknSaved] = useState<string | null>('B');
  const [modernSelected, setModernSelected] = useState<string>('B');
  const [selectedTrendIdx, setSelectedTrendIdx] = useState<number>(TREND_POINTS.length - 1);
  const [expanded, setExpanded] = useState(false);

  const bknAnsweredCount = bknSaved ? 14 : 13;
  const bknProgressPct = Math.round((bknAnsweredCount / 110) * 100);
  const bknHasUnsavedDraft = bknDraft !== null && bknDraft !== bknSaved;

  const currentTabMeta = TABS.find((t) => t.key === activeTab) ?? TABS[0];

  const renderPreviewBody = () => {
    if (activeTab === 'exam') {
      if (examMode === 'bkn') {
        return (
          <div
            style={{ colorScheme: 'light' }}
            className="bkn-light-scroll overflow-hidden rounded-xl border border-slate-300/90 bg-[#F3F5F9] text-slate-900 shadow-inner"
          >
            {/* Authentic BKN Blue-to-Purple Gradient Header */}
            <div className="bg-gradient-to-r from-[#4B75E6] via-[#5968E2] to-[#6B57D8] px-3.5 py-2.5 text-white shadow-xs sm:px-5 sm:py-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 shrink-0">
                  <div className="truncate text-sm font-bold leading-tight tracking-tight text-white sm:text-base">
                    Simulasi CAT SKD CPNS
                  </div>
                  <div className="mt-0.5 truncate text-[11px] font-medium text-white/85">
                    Peserta: Peserta Simulasi
                  </div>
                </div>

                {/* Center Translucent Progress Pill */}
                <div className="hidden min-w-0 max-w-[340px] flex-1 rounded-xl bg-white/18 px-3.5 py-2 backdrop-blur-xs md:block">
                  <div className="tabular-nums-mono mb-1 flex items-center justify-end text-[11px] font-semibold leading-none text-white/95">
                    {bknAnsweredCount} / 110
                  </div>
                  <div className="h-[6px] w-full overflow-hidden rounded-full bg-white/85">
                    <div
                      className="h-full rounded-full bg-[#1570EF] transition-[width] duration-300"
                      style={{ width: `${Math.max(4, bknProgressPct)}%` }}
                    />
                  </div>
                </div>

                {/* Right Countdown Timer Pill */}
                <div className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white/20 px-3 py-1.5 text-white backdrop-blur-xs sm:px-3.5 sm:py-2">
                  <Clock className="h-4 w-4 shrink-0 text-white" />
                  <span className="tabular-nums-mono text-xs font-extrabold tracking-tight sm:text-sm">
                    01:34:34
                  </span>
                </div>
              </div>
            </div>

            {/* 2-Column Authentic BKN Workspace: Navigasi LEFT, Question Card RIGHT */}
            <div className="grid items-start gap-3.5 p-3.5 lg:grid-cols-12">
              {/* LEFT: Navigasi Soal */}
              <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)] lg:col-span-4">
                <div className="flex items-center justify-between border-b border-slate-200/80 px-3.5 py-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <List className="h-3.5 w-3.5 text-slate-700" />
                    <span>Navigasi Soal</span>
                  </div>
                  <span className="tabular-nums-mono rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                    {bknAnsweredCount}/110
                  </span>
                </div>

                <div className="p-3">
                  <div className="tabular-nums-mono grid grid-cols-6 gap-[5px] text-center text-[11px] font-bold">
                    {Array.from({ length: 24 }, (_, i) => i + 1).map((num) => {
                      const isCurrent = num === 14;
                      const isAnswered =
                        (num <= 13 && num !== 4 && num !== 10) ||
                        num === 17 ||
                        (num === 14 && bknSaved !== null);
                      const tileClass = isCurrent
                        ? 'bg-[#FACC15] text-slate-900 ring-2 ring-[#EAB308]/60'
                        : isAnswered
                          ? 'bg-[#16A34A] text-white'
                          : 'bg-[#DC2626] text-white';
                      return (
                        <span
                          key={num}
                          className={`flex h-[28px] items-center justify-center rounded-[5px] ${tileClass}`}
                        >
                          {num}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 border-t border-slate-200/80 bg-slate-50/70 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[10.5px] font-medium text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-[3px] bg-[#16A34A]" />
                      Dijawab ({bknAnsweredCount})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-[3px] bg-[#DC2626]" />
                      Belum ({110 - bknAnsweredCount})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-[3px] bg-[#FACC15] ring-1 ring-[#EAB308]" />
                      Aktif
                    </span>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-[#16A34A] px-3 text-xs font-bold text-white shadow-2xs">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Selesai Ujian
                    </div>
                    <div className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600">
                      <LogOut className="h-3.5 w-3.5" />
                      Keluar
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT: Question Workspace Card */}
              <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)] sm:p-5 lg:col-span-8">
                <div>
                  <div className="tabular-nums-mono text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                    Soal 14 dari 110
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full bg-[#1570EF] px-3 py-0.5 text-[11px] font-bold text-white shadow-2xs">
                      Tes Wawasan Kebangsaan (TWK)
                    </span>
                    {bknSaved && !bknHasUnsavedDraft && (
                      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                        Tersimpan ({bknSaved})
                      </span>
                    )}
                    {bknHasUnsavedDraft && (
                      <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200">
                        Pilihan {bknDraft} belum disimpan
                      </span>
                    )}
                  </div>
                </div>

                {/* Stem Box with Left Blue Border */}
                <div className="mt-3.5 rounded-lg border-l-[4px] border-[#1570EF] bg-[#F8FAFC] px-3.5 py-3 text-xs leading-relaxed text-slate-800 sm:text-[13px]">
                  Dalam penyelenggaraan pemerintahan yang bersih, seorang ASN menemukan indikasi
                  konflik kepentingan pada proses pengadaan barang. Sikap yang paling mencerminkan
                  pengamalan nilai integritas dan konstitusi adalah...
                </div>

                {/* Options A-E */}
                <div className="mt-3.5 space-y-2">
                  {BKN_OPTIONS.map((opt) => {
                    const active = bknDraft === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setBknDraft(opt.key)}
                        className={`group flex w-full items-start gap-3 rounded-lg border px-3 py-2 text-left transition-all ${
                          active
                            ? 'border-[#1570EF] bg-[#EFF6FF] ring-1 ring-[#1570EF]/25'
                            : 'border-slate-200 bg-white hover:border-[#1570EF]/45 hover:bg-slate-50/80'
                        }`}
                      >
                        <span
                          className={`tabular-nums-mono mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold transition-colors ${
                            active
                              ? 'bg-[#1570EF] text-white'
                              : 'bg-[#F1F5F9] text-slate-800 group-hover:bg-slate-200/80'
                          }`}
                        >
                          {opt.key}
                        </span>
                        <span className="text-xs leading-relaxed text-slate-700">{opt.text}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Bottom Action Bar */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (bknDraft) setBknSaved(bknDraft);
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0B6EFD] px-3.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#095AD3]"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Simpan dan Lanjutkan</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setBknDraft(null);
                      setBknSaved(null);
                    }}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-red-200 bg-white px-3.5 text-xs font-semibold text-red-700 transition-colors hover:border-red-300 hover:bg-red-50"
                  >
                    <ChevronsRight className="h-3.5 w-3.5 text-red-600" />
                    <span>Lewatkan</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      }

      // Modern Exam Sub-View
      return (
        <div className="rounded-xl border border-slate-900/8 bg-light-canvas p-4 dark:border-white/8 dark:bg-obs-canvas sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-brand/14 px-2.5 py-1 text-xs font-bold text-brand dark:bg-brand/18 dark:text-brand-tint">
                UTBK-SNBT • Penalaran Matematika
              </span>
              <span className="tabular-nums-mono rounded-lg bg-white px-2.5 py-1 text-xs text-slate-600 shadow-2xs dark:bg-obs-elevated dark:text-obs-text-secondary">
                Durasi soal: 00:48
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              <span className="rounded-lg bg-white px-2 py-1 font-bold text-slate-600 shadow-2xs dark:bg-obs-elevated dark:text-obs-text-secondary">
                A- / A+
              </span>
              <span className="rounded-lg bg-white px-2 py-1 font-bold text-slate-600 shadow-2xs dark:bg-obs-elevated dark:text-obs-text-secondary">
                Fullscreen
              </span>
              <span className="rounded-lg bg-white px-2 py-1 font-bold text-slate-600 shadow-2xs dark:bg-obs-elevated dark:text-obs-text-secondary">
                Shortcut ?
              </span>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-12">
            <div className="rounded-xl border border-slate-900/8 bg-white p-4 dark:border-white/8 dark:bg-obs-card lg:col-span-8">
              <div className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-obs-text-muted">
                Soal 18 dari 20 • Dukungan KaTeX Offline &amp; Gambar
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-800 dark:text-obs-text">
                <RichMathText text="Sebuah tangki air terisi penuh dalam waktu 6 jam oleh pipa A dan 4 jam oleh pipa B. Jika kedua pipa dibuka bersamaan, debit gabungan mengikuti persamaan $\frac{1}{t} = \frac{1}{6} + \frac{1}{4}$. Waktu pengisian penuh adalah..." />
              </p>
              <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2 sm:text-sm">
                {MODERN_OPTIONS.map((opt) => {
                  const active = modernSelected === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setModernSelected(opt.key)}
                      className={`rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                        active
                          ? 'border-brand bg-brand/12 font-bold text-brand dark:bg-brand/18 dark:text-brand-tint'
                          : 'border-slate-900/8 bg-light-elevated/70 text-slate-700 hover:border-brand/40 dark:border-white/8 dark:bg-obs-elevated dark:text-obs-text-secondary'
                      }`}
                    >
                      {opt.key}. {opt.text} {active ? '✓' : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-slate-900/8 bg-white p-4 dark:border-white/8 dark:bg-obs-card lg:col-span-4">
              <div className="text-xs font-bold text-slate-900 dark:text-obs-text">
                Filter Status Grid
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                <span className="rounded-md bg-brand px-2 py-1 font-bold text-white">Semua</span>
                <span className="rounded-md bg-light-elevated px-2 py-1 text-slate-600 dark:bg-obs-elevated dark:text-obs-text-secondary">
                  Kosong (2)
                </span>
                <span className="rounded-md bg-light-elevated px-2 py-1 text-slate-600 dark:bg-obs-elevated dark:text-obs-text-secondary">
                  Ragu (1)
                </span>
              </div>
              <div className="tabular-nums-mono mt-3 grid grid-cols-5 gap-1.5 text-center text-xs font-bold">
                {[11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((num) => {
                  const cls =
                    num === 18
                      ? 'bg-brand text-white ring-2 ring-brand/45'
                      : num === 13
                        ? 'bg-amber-400 text-slate-950'
                        : num >= 19
                          ? 'bg-light-elevated text-slate-500 dark:bg-obs-elevated dark:text-obs-text-muted'
                          : 'bg-emerald-600 text-white dark:bg-obs-accent';
                  return (
                    <span key={num} className={`rounded-lg py-1.5 ${cls}`}>
                      {num}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (activeTab === 'dashboard') {
      const selectedPoint = TREND_POINTS[selectedTrendIdx] ?? TREND_POINTS[TREND_POINTS.length - 1];
      return (
        <div className="rounded-xl border border-slate-900/8 bg-light-canvas p-4 dark:border-white/8 dark:bg-obs-canvas sm:p-5">
          {/* KPI Row */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-900/8 bg-white p-3.5 dark:border-white/8 dark:bg-obs-card">
              <div className="text-xs text-slate-500 dark:text-obs-text-muted">Total Paket Soal</div>
              <div className="tabular-nums-mono mt-1 text-2xl font-extrabold text-slate-900 dark:text-obs-text">
                12
              </div>
              <div className="mt-0.5 text-xs font-medium text-emerald-700 dark:text-obs-accent-tint">
                +4 Demo Siap Pakai
              </div>
            </div>
            <div className="rounded-xl border border-slate-900/8 bg-white p-3.5 dark:border-white/8 dark:bg-obs-card">
              <div className="text-xs text-slate-500 dark:text-obs-text-muted">Tryout Selesai</div>
              <div className="tabular-nums-mono mt-1 text-2xl font-extrabold text-slate-900 dark:text-obs-text">
                18
              </div>
              <div className="mt-0.5 text-xs font-medium text-brand dark:text-brand-tint">
                14 Lulus PG
              </div>
            </div>
            <div className="rounded-xl border border-slate-900/8 bg-white p-3.5 dark:border-white/8 dark:bg-obs-card">
              <div className="text-xs text-slate-500 dark:text-obs-text-muted">Rata-rata Akurasi</div>
              <div className="tabular-nums-mono mt-1 text-2xl font-extrabold text-emerald-600 dark:text-obs-accent-tint">
                82.4%
              </div>
              <div className="mt-0.5 text-xs font-medium text-emerald-700 dark:text-obs-accent-tint">
                ↑ +6.2% bulan ini
              </div>
            </div>
            <div className="rounded-xl border border-slate-900/8 bg-white p-3.5 dark:border-white/8 dark:bg-obs-card">
              <div className="text-xs text-slate-500 dark:text-obs-text-muted">Rata-rata / Soal</div>
              <div className="tabular-nums-mono mt-1 text-2xl font-extrabold text-slate-900 dark:text-obs-text">
                46d
              </div>
              <div className="mt-0.5 text-xs text-slate-500 dark:text-obs-text-muted">
                Target ideal &lt; 54d
              </div>
            </div>
          </div>

          {/* Interactive Score Trend SVG Chart */}
          <div className="mt-4 rounded-xl border border-slate-900/8 bg-white p-4 dark:border-white/8 dark:bg-obs-card">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-obs-text">
                  Grafik Tren Perkembangan Nilai
                </div>
                <div className="text-xs text-slate-500 dark:text-obs-text-muted">
                  6 Simulasi CPNS SKD Terakhir • Pilih titik:{' '}
                  <strong className="tabular-nums-mono text-brand dark:text-brand-tint">
                    {selectedPoint.label} = {selectedPoint.score} poin
                  </strong>
                </div>
              </div>
              <span className="rounded-full bg-emerald-500/14 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-obs-accent-tint">
                Tren Naik +54 Poin
              </span>
            </div>

            <svg
              viewBox="0 0 600 155"
              className="h-36 w-full overflow-visible"
              role="img"
              aria-label="Grafik tren skor 6 tryout terakhir dari 372 ke 426"
            >
              <defs>
                <linearGradient id="landingTrendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3B5BDB" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#3B5BDB" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              {/* Passing grade reference line */}
              <line
                x1="20"
                y1="95"
                x2="580"
                y2="95"
                stroke="#10B981"
                strokeWidth="1.5"
                strokeDasharray="5 5"
                opacity="0.6"
              />
              <text x="578" y="88" textAnchor="end" fill="#10B981" fontSize="12" fontWeight="600">
                PG 311
              </text>
              {/* Area & Polyline */}
              <path
                d="M 36 112 L 142 98 L 248 82 L 354 68 L 460 52 L 564 30 L 564 134 L 36 134 Z"
                fill="url(#landingTrendGrad)"
              />
              <path
                d="M 36 112 L 142 98 L 248 82 L 354 68 L 460 52 L 564 30"
                fill="none"
                stroke="#3B5BDB"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Interactive Nodes */}
              {TREND_POINTS.map((pt, idx) => {
                const isSelected = idx === selectedTrendIdx;
                return (
                  <g
                    key={pt.label}
                    onClick={() => setSelectedTrendIdx(idx)}
                    onMouseEnter={() => setSelectedTrendIdx(idx)}
                    className="cursor-pointer"
                  >
                    <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 6 : 4.5}
                      fill={isSelected ? '#10B981' : '#3B5BDB'}
                      stroke={isSelected ? '#FFFFFF' : 'none'}
                      strokeWidth={isSelected ? 2 : 0}
                    />
                    {isSelected && (
                      <text
                        x={pt.x}
                        y={pt.y - 12}
                        textAnchor="middle"
                        fill="#10B981"
                        fontSize="12"
                        fontWeight="700"
                      >
                        {pt.score}
                      </text>
                    )}
                    <text
                      x={pt.x}
                      y="148"
                      textAnchor="middle"
                      fill="#94A3B8"
                      fontSize="12"
                      fontWeight={isSelected ? '700' : '500'}
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      );
    }

    if (activeTab === 'scorecard') {
      return (
        <div className="rounded-xl border border-slate-900/8 bg-light-canvas p-4 dark:border-white/8 dark:bg-obs-canvas sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
            <div>
              <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white dark:bg-obs-accent">
                LULUS PASSING GRADE • JALUR UMUM
              </span>
              <h3 className="mt-2 text-base font-extrabold text-slate-900 dark:text-obs-text sm:text-lg">
                Simulasi CPNS SKD 2026 (KepmenPANRB 674/2026)
              </h3>
              <p className="text-xs text-slate-600 dark:text-obs-text-secondary">
                Durasi pengerjaan: 86 menit 14 detik • Pembahasan lengkap tersimpan permanen
              </p>
            </div>
            <div className="text-left sm:text-right">
              <div className="text-xs font-semibold text-slate-600 dark:text-obs-text-secondary">
                Total Skor
              </div>
              <div className="tabular-nums-mono text-3xl font-extrabold text-emerald-700 dark:text-obs-accent-tint">
                426{' '}
                <span className="text-sm font-semibold text-slate-500 dark:text-obs-text-muted">
                  / 550
                </span>
              </div>
            </div>
          </div>

          {/* Subtest Passing Grade Breakdown using real ProgressBar */}
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-900/8 bg-white p-3.5 dark:border-white/8 dark:bg-obs-card">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-900 dark:text-obs-text">TWK</span>
                <span className="text-emerald-700 dark:text-obs-accent-tint">Lulus (PG 65)</span>
              </div>
              <div className="tabular-nums-mono mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-obs-text">
                95{' '}
                <span className="text-xs font-normal text-slate-500 dark:text-obs-text-muted">
                  / 150
                </span>
              </div>
              <ProgressBar
                value={95}
                max={150}
                markerValue={65}
                markerLabel="Passing Grade TWK: 65"
                tone="primary"
                className="mt-2.5"
              />
            </div>

            <div className="rounded-xl border border-slate-900/8 bg-white p-3.5 dark:border-white/8 dark:bg-obs-card">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-900 dark:text-obs-text">TIU</span>
                <span className="text-emerald-700 dark:text-obs-accent-tint">Lulus (PG 80)</span>
              </div>
              <div className="tabular-nums-mono mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-obs-text">
                135{' '}
                <span className="text-xs font-normal text-slate-500 dark:text-obs-text-muted">
                  / 175
                </span>
              </div>
              <ProgressBar
                value={135}
                max={175}
                markerValue={80}
                markerLabel="Passing Grade TIU: 80"
                tone="success"
                className="mt-2.5"
              />
            </div>

            <div className="rounded-xl border border-slate-900/8 bg-white p-3.5 dark:border-white/8 dark:bg-obs-card">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-900 dark:text-obs-text">TKP (Bobot 1–5)</span>
                <span className="text-emerald-700 dark:text-obs-accent-tint">Lulus (PG 166)</span>
              </div>
              <div className="tabular-nums-mono mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-obs-text">
                196{' '}
                <span className="text-xs font-normal text-slate-500 dark:text-obs-text-muted">
                  / 225
                </span>
              </div>
              <ProgressBar
                value={196}
                max={225}
                markerValue={166}
                markerLabel="Passing Grade TKP: 166"
                tone="success"
                className="mt-2.5"
              />
            </div>
          </div>

          {/* Topic Analytics */}
          <div className="mt-4 rounded-xl border border-slate-900/8 bg-white p-3.5 dark:border-white/8 dark:bg-obs-card">
            <div className="mb-2 text-xs font-bold text-slate-900 dark:text-obs-text">
              Analitik per Sub-Materi / Kisi-Kisi
            </div>
            <div className="grid gap-2 text-xs sm:grid-cols-2">
              <div className="flex items-center justify-between gap-2 rounded-lg bg-light-elevated px-3 py-2 dark:bg-obs-elevated">
                <span className="text-slate-700 dark:text-obs-text-secondary">
                  Silogisme &amp; Penalaran Analitis
                </span>
                <span className="tabular-nums-mono font-bold text-emerald-700 dark:text-obs-accent-tint">
                  90% (9/10)
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-light-elevated px-3 py-2 dark:bg-obs-elevated">
                <span className="text-slate-700 dark:text-obs-text-secondary">
                  Figural &amp; Rotasi Spasial
                </span>
                <span className="tabular-nums-mono font-bold text-amber-700 dark:text-amber-300">
                  60% (6/10) • Perlu Latihan
                </span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Bank Soal & Import ZIP
    return (
      <div className="rounded-xl border border-slate-900/8 bg-light-canvas p-4 dark:border-white/8 dark:bg-obs-canvas sm:p-5">
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-brand/40 bg-brand/6 p-5 text-center lg:col-span-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-white btn-primary-shadow">
              <Upload className="h-5 w-5" />
            </div>
            <div className="mt-3 text-sm font-bold text-slate-900 dark:text-obs-text">
              Import Excel, CSV, JSON, atau ZIP
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-obs-text-secondary">
              Dukung paket soal + folder gambar figural lokal dalam 1 arsip{' '}
              <span className="tabular-nums-mono font-semibold">.zip</span> &amp; validasi otomatis
              baris demi baris.
            </p>
            <div className="tabular-nums-mono mt-3 flex flex-wrap justify-center gap-1.5 text-xs">
              <span className="rounded-md border border-slate-900/10 bg-white px-2 py-0.5 text-slate-700 dark:border-white/10 dark:bg-obs-card dark:text-obs-text-secondary">
                .xlsx
              </span>
              <span className="rounded-md border border-slate-900/10 bg-white px-2 py-0.5 text-slate-700 dark:border-white/10 dark:bg-obs-card dark:text-obs-text-secondary">
                .csv
              </span>
              <span className="rounded-md border border-slate-900/10 bg-white px-2 py-0.5 text-slate-700 dark:border-white/10 dark:bg-obs-card dark:text-obs-text-secondary">
                .json
              </span>
              <span className="rounded-md bg-brand/15 px-2 py-0.5 font-bold text-brand dark:text-brand-tint">
                .zip + gambar
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-900/8 bg-white p-4 dark:border-white/8 dark:bg-obs-card lg:col-span-7">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-900 dark:text-obs-text">
                Pratinjau Validasi — Tryout_TIU_Figural.zip
              </div>
              <span className="rounded-full bg-emerald-500/14 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-obs-accent-tint">
                110 / 110 Valid
              </span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2 rounded-lg bg-light-elevated p-2.5 dark:bg-obs-elevated">
                <div className="min-w-0 text-slate-700 dark:text-obs-text-secondary">
                  <span className="font-bold text-brand dark:text-brand-tint">TIU • Numerik</span> —{' '}
                  <RichMathText text="Persamaan kuadrat $x^2 - 5x + 6 = 0$" />
                </div>
                <span className="shrink-0 rounded bg-emerald-500/14 px-2 py-0.5 font-semibold text-emerald-700 dark:text-obs-accent-tint">
                  LaTeX OK
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-light-elevated p-2.5 dark:bg-obs-elevated">
                <div className="min-w-0 text-slate-700 dark:text-obs-text-secondary">
                  <span className="font-bold text-violet-600 dark:text-violet-400">
                    Tes IQ • Spasial
                  </span>{' '}
                  — Rotasi gambar{' '}
                  <span className="tabular-nums-mono font-medium">fig_04.png</span> + 5 opsi gambar
                </div>
                <span className="shrink-0 rounded bg-emerald-500/14 px-2 py-0.5 font-semibold text-emerald-700 dark:text-obs-accent-tint">
                  6 Gambar OK
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-light-elevated p-2.5 dark:bg-obs-elevated">
                <div className="min-w-0 text-slate-700 dark:text-obs-text-secondary">
                  <span className="font-bold text-amber-700 dark:text-amber-300">
                    TKP • Pelayanan
                  </span>{' '}
                  — Skoring bobot{' '}
                  <span className="tabular-nums-mono font-medium">A:3 | B:5 | C:2 | D:4 | E:1</span>
                </div>
                <span className="shrink-0 rounded bg-emerald-500/14 px-2 py-0.5 font-semibold text-emerald-700 dark:text-obs-accent-tint">
                  Weighted OK
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section id="preview" className="py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <div className="text-xs font-bold tracking-widest text-brand uppercase dark:text-brand-tint">
            Pratinjau Interaktif Langsung
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-obs-text sm:text-3xl">
            Jelajahi{' '}
            <span className="font-editorial text-[1.08em] text-brand dark:text-brand-tint">
              Setiap Layar
            </span>{' '}
            CBT Lab
          </h2>
          <p className="mt-2.5 text-sm text-slate-600 dark:text-obs-text-secondary">
            Pratinjau langsung berbasis komponen asli CBT Lab—tajam di semua ukuran layar, responsif
            di ponsel, dan otomatis menyesuaikan mode terang maupun gelap.
          </p>
        </Reveal>

        {/* Tab Selector Strip */}
        <Reveal delay={90}>
          <div className="mt-8 flex items-center justify-start gap-2 overflow-x-auto pb-2 sm:justify-center">
            {TABS.map((tab) => {
              const isActive = tab.key === activeTab;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`shrink-0 rounded-xl border px-4 py-2.5 text-xs font-bold transition-all sm:text-sm ${
                    isActive
                      ? 'border-brand bg-brand text-white btn-primary-shadow'
                      : 'border-slate-900/10 bg-white text-slate-600 hover:bg-light-elevated hover:text-slate-900 dark:border-white/10 dark:bg-obs-card dark:text-obs-text-secondary dark:hover:bg-obs-elevated dark:hover:text-obs-text'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </Reveal>

        {/* Browser Frame Container */}
        <Reveal delay={170}>
          <div className="surface-card mt-5 overflow-hidden rounded-2xl border border-slate-900/10 bg-white dark:border-white/10 dark:bg-obs-card">
          {/* Window Chrome */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/8 bg-light-elevated px-4 py-3 dark:border-white/8 dark:bg-obs-elevated/90">
            <div className="flex min-w-0 items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-500/80" />
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400/80" />
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500/80" />
              <span className="tabular-nums-mono ml-1.5 truncate rounded-md border border-slate-900/8 bg-white px-2.5 py-0.5 text-xs text-slate-500 dark:border-white/8 dark:bg-obs-card dark:text-obs-text-muted">
                {currentTabMeta.url}
              </span>
            </div>

            {activeTab === 'exam' && (
              <div className="flex items-center gap-1 rounded-lg border border-slate-900/10 bg-white p-1 text-xs dark:border-white/10 dark:bg-obs-card">
                <button
                  type="button"
                  onClick={() => setExamMode('bkn')}
                  className={`rounded-md px-2.5 py-1 font-bold transition-colors ${
                    examMode === 'bkn'
                      ? 'bg-brand text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:text-obs-text'
                  }`}
                >
                  Mode BKN CAT
                </button>
                <button
                  type="button"
                  onClick={() => setExamMode('modern')}
                  className={`rounded-md px-2.5 py-1 font-bold transition-colors ${
                    examMode === 'modern'
                      ? 'bg-brand text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:text-obs-text'
                  }`}
                >
                  Mode Modern
                </button>
              </div>
            )}
          </div>

          {/* Active Preview Body */}
          <div className="p-4 sm:p-6">{renderPreviewBody()}</div>

          {/* Caption Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/8 bg-light-elevated/80 px-4 py-3 text-xs text-slate-600 dark:border-white/8 dark:bg-obs-elevated/70 dark:text-obs-text-secondary">
            <span>{currentTabMeta.caption}</span>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="inline-flex items-center gap-1 font-semibold text-brand hover:underline dark:text-brand-tint"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Perbesar Tampilan
            </button>
          </div>
          </div>
        </Reveal>
      </div>

      {/* Expanded Lightbox Modal */}
      {expanded && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          onClick={() => setExpanded(false)}
          role="dialog"
          aria-modal="true"
          aria-label={currentTabMeta.label}
        >
          <div
            className="animate-modal-enter max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-slate-900/10 bg-white p-4 shadow-2xl dark:border-white/10 dark:bg-obs-card sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-extrabold text-slate-900 dark:text-obs-text">
                  {currentTabMeta.label}
                </div>
                <div className="text-xs text-slate-500 dark:text-obs-text-muted">
                  {currentTabMeta.caption}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Tutup pratinjau"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-900/10 bg-light-elevated text-slate-600 hover:text-slate-900 dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:text-obs-text"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderPreviewBody()}
          </div>
        </div>
      )}
    </section>
  );
}
