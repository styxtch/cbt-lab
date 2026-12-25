import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  Clock,
  Eraser,
  Flag,
  Keyboard,
  List,
  LogOut,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Play,
  Save,
  Sun,
  Timer,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import { ProgressBar } from '../../../components/ui/ProgressBar';
import { RichMathText } from '../../../components/ui/RichMathText';
import { usePreferencesStore } from '../../../stores/usePreferencesStore';
import { Reveal } from './Reveal';

type PreviewTabKey = 'exam' | 'dashboard' | 'scorecard' | 'bank';
type ExamViewSubMode = 'bkn' | 'modern';
type DashboardPreviewDomain = 'CPNS_SKD' | 'UTBK';
type ModernNavFilter = 'ALL' | 'UNANSWERED' | 'FLAGGED';
type ModernFontScale = 'sm' | 'md' | 'lg';

const MODERN_FONT_ORDER: ModernFontScale[] = ['sm', 'md', 'lg'];

const MODERN_SHORTCUT_LIST = [
  { keys: ['A', 'D'], sep: '–', label: 'Pilih opsi jawaban' },
  { keys: ['←', '→'], sep: '/', label: 'Pindah soal sebelumnya / berikutnya' },
  { keys: ['F'], sep: '', label: 'Tandai / hapus tanda ragu-ragu' },
  { keys: ['Backspace'], sep: '', label: 'Kosongkan jawaban soal aktif' },
  { keys: ['?'], sep: '', label: 'Buka / tutup panduan pintasan' },
];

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
      'Tampilan gaya CAT BKN & Mode Modern dengan navigasi grid, tanda ragu-ragu, dan auto-save instan.',
  },
  {
    key: 'dashboard',
    label: '2. Dashboard & Tren Nilai',
    url: 'cbt-lab.app/dashboard',
    caption:
      'Ringkasan progres belajar, filter tren per jenis ujian & subtes, serta garis ambang batas passing grade.',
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

const SKD_TREND_POINTS = [
  { label: 'TO 1', date: '10 Des', title: 'Tryout SKD CPNS #1', score: 372, max: 550, pct: 68, x: 56, y: 76, passed: true },
  { label: 'TO 2', date: '13 Des', title: 'Tryout SKD CPNS #2', score: 386, max: 550, pct: 70, x: 162, y: 72, passed: true },
  { label: 'TO 3', date: '16 Des', title: 'Tryout SKD CPNS #3', score: 398, max: 550, pct: 72, x: 268, y: 69, passed: true },
  { label: 'TO 4', date: '19 Des', title: 'Tryout SKD CPNS #4', score: 407, max: 550, pct: 74, x: 374, y: 65, passed: true },
  { label: 'TO 5', date: '22 Des', title: 'Tryout SKD CPNS #5', score: 416, max: 550, pct: 76, x: 480, y: 61, passed: true },
  { label: 'TO 6', date: '24 Des', title: 'Tryout SKD CPNS #6', score: 426, max: 550, pct: 77, x: 586, y: 58, passed: true },
];

const UTBK_TREND_POINTS = [
  { label: 'TO 1', date: '11 Des', title: 'Tryout UTBK-SNBT #1', score: 580, max: 1000, pct: 58, x: 56, y: 92, passed: null },
  { label: 'TO 2', date: '14 Des', title: 'Tryout UTBK-SNBT #2', score: 615, max: 1000, pct: 62, x: 162, y: 85, passed: null },
  { label: 'TO 3', date: '17 Des', title: 'Tryout UTBK-SNBT #3', score: 640, max: 1000, pct: 64, x: 268, y: 81, passed: null },
  { label: 'TO 4', date: '20 Des', title: 'Tryout UTBK-SNBT #4', score: 675, max: 1000, pct: 68, x: 374, y: 74, passed: null },
  { label: 'TO 5', date: '22 Des', title: 'Tryout UTBK-SNBT #5', score: 695, max: 1000, pct: 70, x: 480, y: 70, passed: null },
  { label: 'TO 6', date: '24 Des', title: 'Tryout UTBK-SNBT #6', score: 730, max: 1000, pct: 73, x: 586, y: 65, passed: null },
];

function buildPreviewCurve(pts: Array<{ x: number; y: number }>): string {
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const midX = ((pts[i].x + pts[i + 1].x) / 2).toFixed(1);
    d += ` C ${midX} ${pts[i].y}, ${midX} ${pts[i + 1].y}, ${pts[i + 1].x} ${pts[i + 1].y}`;
  }
  return d;
}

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
  const globalTheme = usePreferencesStore((s) => s.theme);
  const [activeTab, setActiveTab] = useState<PreviewTabKey>('exam');
  const [examMode, setExamMode] = useState<ExamViewSubMode>('modern');
  const [bknDraft, setBknDraft] = useState<string | null>('B');
  const [bknSaved, setBknSaved] = useState<string | null>('B');
  const [modernSelected, setModernSelected] = useState<string | null>('B');
  const [modernFlagged, setModernFlagged] = useState(false);
  const [modernShortcutsOpen, setModernShortcutsOpen] = useState(false);
  const [modernThemeOverride, setModernThemeOverride] = useState<{
    base: 'light' | 'dark';
    mode: 'light' | 'dark';
  } | null>(null);
  const [modernFontScale, setModernFontScale] = useState<ModernFontScale>('md');
  const [modernPaused, setModernPaused] = useState(false);
  const [modernNavFilter, setModernNavFilter] = useState<ModernNavFilter>('ALL');
  const [dashboardDomain, setDashboardDomain] = useState<DashboardPreviewDomain>('CPNS_SKD');
  const [selectedTrendIdx, setSelectedTrendIdx] = useState<number>(SKD_TREND_POINTS.length - 1);
  const [expanded, setExpanded] = useState(false);

  const effectiveModernTheme =
    modernThemeOverride && modernThemeOverride.base === globalTheme
      ? modernThemeOverride.mode
      : globalTheme;
  const isModernDark = effectiveModernTheme === 'dark';
  const modernFontIdx = MODERN_FONT_ORDER.indexOf(modernFontScale);

  useEffect(() => {
    if (!modernShortcutsOpen) return;
    const handleMouseDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('[data-modern-shortcuts]')) {
        setModernShortcutsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [modernShortcutsOpen]);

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
                <div className="hidden min-w-0 max-w-[340px] flex-1 rounded-xl bg-white/18 px-3.5 py-2 md:block">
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
                <div className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white/20 px-3 py-1.5 text-white sm:px-3.5 sm:py-2">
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

      // Modern Exam Sub-View — Faithful replica of ExamRunnerPage + QuestionCard + QuestionGrid
      const modernAnsweredCount = modernSelected ? 17 : 16;
      const modernUnansweredCount = 20 - modernAnsweredCount;
      const modernProgressPct = Math.round((modernAnsweredCount / 20) * 100);
      const modernFlagCount = modernFlagged ? 2 : 1;

      const isModernNumAnswered = (num: number) =>
        (num <= 17 && num !== 14) || (num === 18 && modernSelected !== null);
      const isModernNumFlagged = (num: number) => num === 13 || (num === 18 && modernFlagged);

      const modernFilteredNumbers = Array.from({ length: 20 }, (_, i) => i + 1).filter((num) => {
        if (modernNavFilter === 'UNANSWERED') return !isModernNumAnswered(num);
        if (modernNavFilter === 'FLAGGED') return isModernNumFlagged(num);
        return true;
      });

      const stemTextClass =
        modernFontScale === 'sm'
          ? 'text-xs leading-relaxed'
          : modernFontScale === 'lg'
            ? 'text-[15.5px] sm:text-base leading-relaxed'
            : 'text-[13.5px] sm:text-sm leading-relaxed';

      const optionTextClass =
        modernFontScale === 'sm'
          ? 'text-[11.5px]'
          : modernFontScale === 'lg'
            ? 'text-sm sm:text-[15px]'
            : 'text-xs sm:text-[13px]';

      const m = isModernDark
        ? {
            shell: 'border-white/8 bg-obs-canvas text-obs-text',
            topbar: 'border-white/8 bg-obs-canvas/95',
            railTrack: 'bg-white/6',
            card: 'border-white/8 bg-obs-card',
            divider: 'border-white/6',
            title: 'text-obs-text',
            secondary: 'text-obs-text-secondary',
            muted: 'text-obs-text-muted',
            controlBtn:
              'border-white/10 bg-obs-card text-obs-text-secondary hover:bg-obs-elevated hover:text-obs-text',
            controlBtnActive: 'border-brand bg-[#3B5BDB]/16 text-brand-tint',
            controlTextBtn:
              'border-white/10 bg-obs-card text-obs-text hover:bg-obs-elevated',
            actionBtn: 'border-white/10 bg-obs-elevated text-obs-text',
            actionBtnHover: 'hover:bg-obs-hover',
            pillSoft: 'border-white/8 bg-obs-elevated text-obs-text-secondary',
            brandBadge: 'border-brand/35 bg-brand/16 text-brand-tint',
            savedText: 'text-obs-accent-tint',
            timerIcon: 'text-brand-tint',
            optionIdle:
              'border-white/8 bg-obs-card hover:border-white/15 hover:bg-obs-elevated',
            optionSelected: 'border-brand bg-[#3B5BDB]/16 ring-2 ring-[#3B5BDB]/20',
            optionBadgeIdle: 'border-white/8 bg-obs-elevated text-obs-text-secondary',
            optionLabelText: 'text-obs-text',
            clearBtn: 'text-obs-text-secondary hover:bg-obs-elevated hover:text-obs-text',
            segmentedTrack: 'border-white/6 bg-obs-elevated',
            segmentedActive: 'bg-obs-card text-obs-text shadow-xs',
            segmentedIdle: 'text-obs-text-secondary hover:text-obs-text',
            tileEmpty: 'border-white/8 bg-obs-elevated text-obs-text-secondary',
            tileFlagged: 'border-[#F59E0B]/35 bg-[#F59E0B]/14 text-[#FBBF24]',
            tileAnswered: 'border-[#10B981]/32 bg-[#10B981]/14 text-obs-accent-tint',
            tileAnsweredDot: 'bg-obs-accent-tint',
            legendAnswered: 'bg-obs-accent',
            legendFlagged: 'bg-obs-amber',
            legendEmpty: 'border-white/20 bg-obs-elevated',
            flagBadge: 'border-amber-500/35 bg-amber-500/14 text-amber-300',
            popover: 'border-white/12 bg-obs-card shadow-2xl',
            popoverClose: 'text-obs-text-muted hover:text-obs-text',
            kbd: 'border-white/10 bg-obs-elevated text-obs-text',
            pauseOverlay: 'bg-obs-canvas/82',
            pauseCard: 'border-white/12 bg-obs-card shadow-2xl',
            pauseActiveBtn:
              'border-amber-500/40 bg-amber-500/16 text-amber-300 hover:bg-amber-500/24',
            timerPaused: 'border-amber-500/40 bg-amber-500/14 text-amber-300',
          }
        : {
            shell: 'border-slate-900/8 bg-light-canvas text-slate-900',
            topbar: 'border-slate-900/8 bg-white/95',
            railTrack: 'bg-slate-900/6',
            card: 'border-slate-900/8 bg-white',
            divider: 'border-slate-900/6',
            title: 'text-slate-900',
            secondary: 'text-slate-500',
            muted: 'text-slate-400',
            controlBtn:
              'border-slate-900/10 bg-white text-slate-500 hover:bg-light-elevated hover:text-slate-900',
            controlBtnActive: 'border-brand bg-[#3B5BDB]/10 text-brand',
            controlTextBtn:
              'border-slate-900/10 bg-white text-slate-700 hover:bg-light-elevated',
            actionBtn: 'border-slate-900/10 bg-white text-slate-700',
            actionBtnHover: 'hover:bg-light-elevated',
            pillSoft: 'border-slate-900/8 bg-light-elevated text-slate-600',
            brandBadge: 'border-brand/25 bg-brand/10 text-brand',
            savedText: 'text-emerald-700',
            timerIcon: 'text-brand',
            optionIdle:
              'border-slate-900/8 bg-white hover:border-slate-900/15 hover:bg-light-elevated',
            optionSelected: 'border-brand bg-[#3B5BDB]/10 ring-2 ring-[#3B5BDB]/12',
            optionBadgeIdle: 'border-slate-900/8 bg-light-elevated text-slate-700',
            optionLabelText: 'text-slate-800',
            clearBtn: 'text-slate-500 hover:bg-light-elevated hover:text-slate-900',
            segmentedTrack: 'border-slate-900/6 bg-light-elevated',
            segmentedActive: 'bg-white text-slate-900 shadow-xs',
            segmentedIdle: 'text-slate-500 hover:text-slate-900',
            tileEmpty: 'border-slate-900/8 bg-light-elevated text-slate-600',
            tileFlagged: 'border-amber-500/35 bg-amber-500/14 text-amber-800',
            tileAnswered: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700',
            tileAnsweredDot: 'bg-emerald-600',
            legendAnswered: 'bg-emerald-500',
            legendFlagged: 'bg-amber-500',
            legendEmpty: 'border-slate-900/18 bg-light-elevated',
            flagBadge: 'border-amber-500/35 bg-amber-500/14 text-amber-800',
            popover: 'border-slate-900/10 bg-white shadow-xl',
            popoverClose: 'text-slate-400 hover:text-slate-700',
            kbd: 'border-slate-900/10 bg-light-elevated text-slate-700',
            pauseOverlay: 'bg-slate-100/82',
            pauseCard: 'border-slate-900/10 bg-white shadow-xl',
            pauseActiveBtn:
              'border-amber-500/40 bg-amber-500/14 text-amber-800 hover:bg-amber-500/20',
            timerPaused: 'border-amber-500/40 bg-amber-500/12 text-amber-800',
          };

      return (
        <div
          style={{ colorScheme: isModernDark ? 'dark' : 'light' }}
          className={`overflow-hidden rounded-xl border transition-colors duration-200 ${m.shell}`}
        >
          {/* Exam Top Bar with 3px Progress Rail */}
          <div className={`border-b transition-colors duration-200 ${m.topbar}`}>
            <div className={`h-[3px] w-full overflow-hidden ${m.railTrack}`}>
              <div
                className="h-full bg-brand transition-[width] duration-300"
                style={{ width: `${modernProgressPct}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 sm:px-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`inline-flex h-8 items-center gap-1 rounded-[9px] border px-2.5 text-[11px] font-semibold ${m.controlTextBtn}`}
                >
                  <ArrowLeft className="h-3 w-3" />
                  Keluar
                </span>
                <div className="min-w-0">
                  <div className={`truncate text-xs font-bold sm:text-[13px] ${m.title}`}>
                    Tryout UTBK-SNBT 2026
                  </div>
                  <div className={`hidden items-center gap-1.5 text-[10.5px] sm:flex ${m.secondary}`}>
                    <span className="tabular-nums-mono">{modernAnsweredCount}/20 terjawab</span>
                    <span>·</span>
                    <span className={`inline-flex items-center gap-0.5 font-semibold ${m.savedText}`}>
                      <Check className="h-3 w-3" /> Tersimpan otomatis
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {/* 1. Keyboard Shortcuts Popover */}
                <div data-modern-shortcuts className="relative hidden md:block">
                  <button
                    type="button"
                    title="Pintasan Keyboard"
                    aria-label="Pintasan Keyboard"
                    aria-expanded={modernShortcutsOpen}
                    onClick={() => setModernShortcutsOpen((prev) => !prev)}
                    className={`flex h-8 w-8 items-center justify-center rounded-[9px] border transition-colors ${
                      modernShortcutsOpen ? m.controlBtnActive : m.controlBtn
                    }`}
                  >
                    <Keyboard className="h-3.5 w-3.5" />
                  </button>

                  {modernShortcutsOpen && (
                    <div
                      className={`animate-modal-enter absolute right-0 top-10 z-30 w-64 rounded-2xl border p-3.5 ${m.popover}`}
                    >
                      <div className="mb-2.5 flex items-center justify-between">
                        <span className={`text-xs font-bold ${m.title}`}>Pintasan Keyboard</span>
                        <button
                          type="button"
                          onClick={() => setModernShortcutsOpen(false)}
                          aria-label="Tutup pintasan keyboard"
                          className={`rounded p-0.5 transition-colors ${m.popoverClose}`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="space-y-2 text-[11.5px]">
                        {MODERN_SHORTCUT_LIST.map((item) => (
                          <div key={item.label} className="flex items-center justify-between gap-2.5">
                            <span className={m.secondary}>{item.label}</span>
                            <span className="inline-flex shrink-0 items-center gap-1">
                              {item.keys.map((k, idx) => (
                                <span key={k} className="inline-flex items-center gap-1">
                                  {idx > 0 && <span className={`text-[10px] ${m.muted}`}>{item.sep}</span>}
                                  <kbd
                                    className={`rounded-md border px-1.5 py-0.5 font-mono text-[10.5px] font-semibold ${m.kbd}`}
                                  >
                                    {k}
                                  </kbd>
                                </span>
                              ))}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. Preview-only Theme Toggle */}
                <button
                  type="button"
                  title={isModernDark ? 'Mode Terang (Pratinjau)' : 'Mode Gelap (Pratinjau)'}
                  aria-label={isModernDark ? 'Mode Terang Pratinjau' : 'Mode Gelap Pratinjau'}
                  onClick={() =>
                    setModernThemeOverride({
                      base: globalTheme,
                      mode: isModernDark ? 'light' : 'dark',
                    })
                  }
                  className={`hidden h-8 w-8 items-center justify-center rounded-[9px] border transition-colors md:flex ${m.controlBtn}`}
                >
                  {isModernDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                </button>

                {/* 3. Fullscreen / Expand Preview Modal Toggle */}
                <button
                  type="button"
                  title={expanded ? 'Perkecil Tampilan' : 'Perbesar Tampilan'}
                  aria-label={expanded ? 'Perkecil Tampilan' : 'Perbesar Tampilan'}
                  onClick={() => setExpanded((prev) => !prev)}
                  className={`hidden h-8 w-8 items-center justify-center rounded-[9px] border transition-colors md:flex ${
                    expanded ? m.controlBtnActive : m.controlBtn
                  }`}
                >
                  {expanded ? (
                    <Minimize2 className="h-3.5 w-3.5" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" />
                  )}
                </button>

                {/* 4. Font Size Controls (A- / A+) */}
                <div
                  className={`hidden h-8 items-center rounded-[9px] border px-0.5 text-[11px] font-bold sm:flex ${m.controlBtn}`}
                >
                  <button
                    type="button"
                    title="Perkecil ukuran teks soal"
                    aria-label="Perkecil ukuran teks soal"
                    disabled={modernFontIdx <= 0}
                    onClick={() =>
                      setModernFontScale(MODERN_FONT_ORDER[Math.max(0, modernFontIdx - 1)])
                    }
                    className={`rounded-[6px] px-1.5 py-1 transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${m.actionBtnHover}`}
                  >
                    A-
                  </button>
                  <button
                    type="button"
                    title="Perbesar ukuran teks soal"
                    aria-label="Perbesar ukuran teks soal"
                    disabled={modernFontIdx >= MODERN_FONT_ORDER.length - 1}
                    onClick={() =>
                      setModernFontScale(
                        MODERN_FONT_ORDER[Math.min(MODERN_FONT_ORDER.length - 1, modernFontIdx + 1)]
                      )
                    }
                    className={`rounded-[6px] px-1.5 py-1 transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${m.actionBtnHover}`}
                  >
                    A+
                  </button>
                </div>

                {/* 5. Pause / Resume Toggle */}
                <button
                  type="button"
                  onClick={() => setModernPaused((prev) => !prev)}
                  className={`hidden h-8 items-center gap-1 rounded-[9px] border px-2.5 text-[11px] font-semibold transition-colors sm:inline-flex ${
                    modernPaused ? m.pauseActiveBtn : m.controlTextBtn
                  }`}
                >
                  {modernPaused ? (
                    <>
                      <Play className="h-3 w-3" />
                      Lanjut
                    </>
                  ) : (
                    <>
                      <Pause className="h-3 w-3" />
                      Pause
                    </>
                  )}
                </button>

                {/* Timer Pill */}
                <span
                  className={`tabular-nums-mono inline-flex h-8 items-center gap-1.5 rounded-[9px] border px-2.5 text-xs font-extrabold transition-colors ${
                    modernPaused ? m.timerPaused : `${m.card} ${m.title}`
                  }`}
                >
                  <Clock className={`h-3.5 w-3.5 ${modernPaused ? '' : m.timerIcon}`} />
                  00:24:18
                </span>
              </div>
            </div>
          </div>

          {/* 2-Column Workspace */}
          <div className="relative grid items-start gap-4 p-4 lg:grid-cols-12 sm:p-5">
            {/* Pause Overlay */}
            {modernPaused && (
              <div
                className={`absolute inset-0 z-20 flex items-center justify-center p-4 backdrop-blur-xs ${m.pauseOverlay}`}
              >
                <div
                  className={`animate-modal-enter w-full max-w-xs rounded-2xl border p-5 text-center ${m.pauseCard}`}
                >
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                    <Pause className="h-5 w-5" />
                  </div>
                  <div className={`mt-3 text-sm font-extrabold ${m.title}`}>Ujian Dijeda</div>
                  <p className={`mt-1 text-xs leading-relaxed ${m.secondary}`}>
                    Timer &amp; lembar soal dihentikan sementara. Klik lanjutkan untuk kembali ke
                    pratinjau soal.
                  </p>
                  <button
                    type="button"
                    onClick={() => setModernPaused(false)}
                    className="mt-4 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-hover"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Lanjutkan Ujian
                  </button>
                </div>
              </div>
            )}

            {/* LEFT: QuestionCard Replica */}
            <div className={`rounded-[18px] border p-4 sm:p-5 lg:col-span-8 ${m.card}`}>
              {/* Header Metadata */}
              <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-3 ${m.divider}`}>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`tabular-nums-mono text-xs font-extrabold sm:text-sm ${m.title}`}>
                    Soal No. 18
                  </span>
                  <span className={`text-[11px] ${m.muted}`}>dari 20</span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${m.brandBadge}`}
                  >
                    Penalaran Matematika
                  </span>
                  <span
                    className={`hidden rounded-full border px-2.5 py-0.5 text-[11px] font-semibold sm:inline-flex ${m.pillSoft}`}
                  >
                    Debit &amp; Rasio
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`tabular-nums-mono inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${m.pillSoft}`}
                  >
                    <Timer className={`h-3 w-3 ${m.muted}`} />
                    00:48
                  </span>
                  {modernFlagged && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${m.flagBadge}`}
                    >
                      <Flag className="h-2.5 w-2.5" /> Ragu-ragu
                    </span>
                  )}
                </div>
              </div>

              {/* Stem */}
              <p className={`mt-3.5 font-medium transition-[font-size] duration-150 ${stemTextClass} ${m.title}`}>
                <RichMathText text="Sebuah tangki air terisi penuh dalam waktu 6 jam oleh pipa A dan 4 jam oleh pipa B. Jika kedua pipa dibuka bersamaan, debit gabungan mengikuti persamaan $\frac{1}{t} = \frac{1}{6} + \frac{1}{4}$. Waktu pengisian penuh adalah..." />
              </p>

              {/* 1-Column Vertical Option Tiles (Real QuestionCard layout) */}
              <div className="mt-4 space-y-2">
                {MODERN_OPTIONS.map((opt) => {
                  const selected = modernSelected === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setModernSelected(opt.key)}
                      className={`group flex w-full items-center gap-3 rounded-[13px] border-[1.5px] px-3 py-2.5 text-left transition-all ${
                        selected ? m.optionSelected : m.optionIdle
                      }`}
                    >
                      <span
                        className={`tabular-nums-mono flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border text-xs font-bold transition-colors ${
                          selected ? 'border-brand bg-brand text-white' : m.optionBadgeIdle
                        }`}
                      >
                        {opt.key}
                      </span>
                      <span
                        className={`font-medium transition-[font-size] duration-150 ${optionTextClass} ${m.optionLabelText}`}
                      >
                        {opt.text}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Desktop Action Bar */}
              <div className={`mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3.5 ${m.divider}`}>
                <span
                  className={`inline-flex h-8 items-center gap-1 rounded-[10px] border px-2.5 text-[11.5px] font-semibold ${m.actionBtn}`}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Sebelumnya
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setModernFlagged((prev) => !prev)}
                    className={`inline-flex h-8 items-center gap-1 rounded-[10px] border px-2.5 text-[11.5px] font-semibold transition-colors ${
                      modernFlagged
                        ? 'border-amber-500/40 bg-amber-400 text-slate-950'
                        : `${m.actionBtn} ${m.actionBtnHover}`
                    }`}
                  >
                    <Flag className="h-3 w-3" />
                    {modernFlagged ? 'Hapus Ragu' : 'Tandai Ragu-ragu'}
                  </button>
                  {modernSelected && (
                    <button
                      type="button"
                      onClick={() => setModernSelected(null)}
                      className={`inline-flex h-8 items-center gap-1 rounded-[10px] px-2 text-[11.5px] font-semibold transition-colors ${m.clearBtn}`}
                    >
                      <Eraser className="h-3 w-3" />
                      Kosongkan
                    </button>
                  )}
                </div>

                <span className="inline-flex h-8 items-center gap-1 rounded-[10px] bg-brand px-3 text-[11.5px] font-semibold text-white">
                  Selanjutnya
                  <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>

            {/* RIGHT: QuestionGrid Replica */}
            <div className={`flex flex-col gap-3.5 rounded-[18px] border p-4 lg:col-span-4 ${m.card}`}>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-bold tracking-[0.06em] uppercase ${m.muted}`}>
                    Navigasi Soal
                  </span>
                  <span className={`tabular-nums-mono text-[11.5px] font-bold ${m.title}`}>
                    {modernAnsweredCount}/20 terjawab
                  </span>
                </div>

                {/* 3-Column Interactive Segmented Filter */}
                <div
                  className={`grid grid-cols-3 gap-0.5 rounded-[10px] border p-[3px] text-center text-[10.5px] font-semibold ${m.segmentedTrack}`}
                >
                  {(
                    [
                      { id: 'ALL' as const, label: 'Semua (20)' },
                      { id: 'UNANSWERED' as const, label: `Kosong (${modernUnansweredCount})` },
                      { id: 'FLAGGED' as const, label: `Ragu (${modernFlagCount})` },
                    ] as const
                  ).map((filterItem) => (
                    <button
                      key={filterItem.id}
                      type="button"
                      onClick={() => setModernNavFilter(filterItem.id)}
                      className={`rounded-[7px] py-1 transition-all ${
                        modernNavFilter === filterItem.id ? m.segmentedActive : m.segmentedIdle
                      }`}
                    >
                      {filterItem.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tinted Glass Number Grid (1–20, 4 rows x 5 cols when ALL) */}
              <div className="tabular-nums-mono grid grid-cols-5 gap-1.5 text-center text-xs font-bold">
                {modernFilteredNumbers.map((num) => {
                  const isCurrent = num === 18;
                  const isFlagged = isModernNumFlagged(num);
                  const isAnswered = isModernNumAnswered(num);

                  let colorClass = m.tileEmpty;
                  if (isFlagged) {
                    colorClass = m.tileFlagged;
                  } else if (isAnswered) {
                    colorClass = m.tileAnswered;
                  }

                  return (
                    <span
                      key={num}
                      className={`relative flex h-8 items-center justify-center rounded-[9px] border transition-colors ${colorClass} ${
                        isCurrent ? `border-brand ring-2 ring-brand ${m.title}` : ''
                      }`}
                    >
                      {num}
                      {isFlagged && isAnswered && (
                        <span
                          className={`absolute right-1 top-1 h-1.5 w-1.5 rounded-full ${m.tileAnsweredDot}`}
                        />
                      )}
                    </span>
                  );
                })}
              </div>

              {/* Legend */}
              <div
                className={`flex flex-wrap items-center gap-x-3 gap-y-1 border-t pt-2.5 text-[10.5px] ${m.divider} ${m.secondary}`}
              >
                <span className="inline-flex items-center gap-1">
                  <span className={`h-2 w-2 rounded-[2px] ${m.legendAnswered}`} />
                  Terjawab
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className={`h-2 w-2 rounded-[2px] ${m.legendFlagged}`} />
                  Ragu-ragu
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className={`h-2 w-2 rounded-[2px] border ${m.legendEmpty}`} />
                  Kosong
                </span>
              </div>

              <div className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-brand text-xs font-semibold text-white">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Selesai &amp; Kumpulkan
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (activeTab === 'dashboard') {
      const points = dashboardDomain === 'CPNS_SKD' ? SKD_TREND_POINTS : UTBK_TREND_POINTS;
      const selectedPoint = points[selectedTrendIdx] ?? points[points.length - 1];
      const curvePath = buildPreviewCurve(points);
      const areaPath = `${curvePath} L ${points[points.length - 1].x} 162 L ${points[0].x} 162 Z`;

      return (
        <div className="rounded-xl border border-slate-900/8 bg-light-canvas p-4 dark:border-white/8 dark:bg-obs-canvas sm:p-5">
          {/* 4 KPI Cards — Faithful replica of DashboardPageDesktop */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-900/8 bg-white p-3.5 dark:border-white/8 dark:bg-obs-card">
              <div className="flex items-center justify-between">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#3B5BDB]/10 text-brand dark:bg-[#3B5BDB]/16 dark:text-brand-tint">
                  <BookOpen className="h-4 w-4" />
                </span>
                <span className="rounded-full border border-slate-900/8 bg-light-elevated px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-white/8 dark:bg-obs-elevated dark:text-obs-text-secondary">
                  Lokal
                </span>
              </div>
              <div>
                <div className="tabular-nums-mono text-lg font-extrabold text-slate-900 dark:text-obs-text sm:text-xl">
                  12 Paket
                </div>
                <div className="text-[11px] font-semibold text-slate-600 dark:text-obs-text-secondary">
                  Bank Soal Tersedia
                </div>
                <div className="text-[10.5px] text-slate-400 dark:text-obs-text-muted">
                  420 butir soal siap latih
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-900/8 bg-white p-3.5 dark:border-white/8 dark:bg-obs-card">
              <div className="flex items-center justify-between">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/11 text-emerald-600 dark:bg-[#10B981]/14 dark:text-obs-accent-tint">
                  <Award className="h-4 w-4" />
                </span>
                <span className="rounded-full bg-emerald-500/14 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-obs-accent-tint">
                  +4 minggu ini
                </span>
              </div>
              <div>
                <div className="tabular-nums-mono text-lg font-extrabold text-slate-900 dark:text-obs-text sm:text-xl">
                  18 Sesi
                </div>
                <div className="text-[11px] font-semibold text-slate-600 dark:text-obs-text-secondary">
                  Simulasi Selesai
                </div>
                <div className="text-[10.5px] text-slate-400 dark:text-obs-text-muted">
                  14 sesi lulus passing grade
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-900/8 bg-white p-3.5 dark:border-white/8 dark:bg-obs-card">
              <div className="flex items-center justify-between">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600 dark:bg-violet-400/14 dark:text-violet-300">
                  <TrendingUp className="h-4 w-4" />
                </span>
                <span className="rounded-full bg-emerald-500/14 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-obs-accent-tint">
                  Baik
                </span>
              </div>
              <div>
                <div className="tabular-nums-mono text-lg font-extrabold text-slate-900 dark:text-obs-text sm:text-xl">
                  78%
                </div>
                <div className="text-[11px] font-semibold text-slate-600 dark:text-obs-text-secondary">
                  Rata-rata Capaian
                </div>
                <div className="text-[10.5px] text-slate-400 dark:text-obs-text-muted">
                  Skor tertinggi: 426 / 550
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 rounded-2xl border border-slate-900/8 bg-white p-3.5 dark:border-white/8 dark:bg-obs-card">
              <div className="flex items-center justify-between">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/11 text-amber-600 dark:bg-[#F59E0B]/14 dark:text-obs-amber">
                  <Timer className="h-4 w-4" />
                </span>
                <span className="rounded-full bg-emerald-500/14 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-obs-accent-tint">
                  Optimal
                </span>
              </div>
              <div>
                <div className="tabular-nums-mono text-lg font-extrabold text-slate-900 dark:text-obs-text sm:text-xl">
                  46 dtk
                </div>
                <div className="text-[11px] font-semibold text-slate-600 dark:text-obs-text-secondary">
                  Kecepatan Jawab
                </div>
                <div className="text-[10.5px] text-slate-400 dark:text-obs-text-muted">
                  Target ideal CAT: &lt; 54 dtk/soal
                </div>
              </div>
            </div>
          </div>

          {/* Upgraded ScoreTrendChart Replica with Domain Filter + Subtest Tabs + PG Line */}
          <div className="mt-4 overflow-hidden rounded-2xl border border-slate-900/8 bg-white dark:border-white/8 dark:bg-obs-card">
            <div className="space-y-2.5 border-b border-slate-900/6 px-4 py-3.5 dark:border-white/6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-obs-text">
                    Tren Perkembangan Nilai
                  </span>
                  <span className="tabular-nums-mono rounded-full bg-emerald-500/14 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-obs-accent-tint">
                    {dashboardDomain === 'CPNS_SKD' ? '+54 poin' : '+150 poin'}
                  </span>
                </div>

                {/* Interactive Exam Domain Filter */}
                <div className="inline-flex flex-wrap items-center gap-1">
                  {(
                    [
                      { id: 'CPNS_SKD' as const, label: 'CPNS SKD' },
                      { id: 'UTBK' as const, label: 'UTBK-SNBT' },
                    ] as const
                  ).map((d) => {
                    const active = dashboardDomain === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          setDashboardDomain(d.id);
                          setSelectedTrendIdx(points.length - 1);
                        }}
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                          active
                            ? 'border-brand/30 bg-brand/12 text-brand dark:border-brand/40 dark:bg-brand/20 dark:text-brand-tint'
                            : 'border-slate-900/8 bg-white text-slate-600 hover:bg-light-elevated dark:border-white/8 dark:bg-obs-elevated/60 dark:text-obs-text-secondary'
                        }`}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-0.5 rounded-[9px] border border-slate-900/6 bg-light-elevated p-[3px] text-[11px] font-semibold dark:border-white/6 dark:bg-obs-elevated">
                  <span className="rounded-[6px] bg-white px-2.5 py-0.5 text-slate-900 shadow-xs dark:bg-obs-card dark:text-obs-text">
                    Total
                  </span>
                  {(dashboardDomain === 'CPNS_SKD'
                    ? ['TWK', 'TIU', 'TKP']
                    : ['PU', 'PK', 'LBI', 'PM']
                  ).map((sub) => (
                    <span
                      key={sub}
                      className="px-2 py-0.5 text-slate-500 dark:text-obs-text-secondary"
                    >
                      {sub}
                    </span>
                  ))}
                </div>

                {dashboardDomain === 'CPNS_SKD' && (
                  <span className="tabular-nums-mono inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-obs-accent-tint">
                    <span className="h-[2px] w-3.5 border-t-2 border-dashed border-emerald-500 dark:border-obs-accent" />
                    Ambang batas PG 311
                  </span>
                )}
              </div>
            </div>

            <div className="p-4">
              <svg
                viewBox="0 0 620 192"
                className="h-44 w-full select-none"
                role="img"
                aria-label="Grafik tren perkembangan nilai 6 tryout terakhir"
              >
                <defs>
                  <linearGradient id="landingTrendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3B5BDB" stopOpacity="0.24" />
                    <stop offset="100%" stopColor="#3B5BDB" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Horizontal Grid Lines (0% - 100%) */}
                {[
                  { label: '100%', y: 22 },
                  { label: '75%', y: 57 },
                  { label: '50%', y: 92 },
                  { label: '25%', y: 127 },
                  { label: '0%', y: 162 },
                ].map((row) => (
                  <g key={row.label}>
                    <line
                      x1="40"
                      x2="600"
                      y1={row.y}
                      y2={row.y}
                      className="stroke-slate-900/8 dark:stroke-white/8"
                      strokeDasharray={row.label === '0%' ? undefined : '4 4'}
                      strokeWidth="1"
                    />
                    <text
                      x="32"
                      y={row.y + 3.5}
                      textAnchor="end"
                      className="fill-slate-400 font-mono text-[10px] dark:fill-obs-text-muted"
                    >
                      {row.label}
                    </text>
                  </g>
                ))}

                {/* Passing Grade Reference Line (CPNS SKD: 311/550 ≈ 57%) */}
                {dashboardDomain === 'CPNS_SKD' && (
                  <g>
                    <line
                      x1="40"
                      x2="600"
                      y1="82"
                      y2="82"
                      stroke="#10B981"
                      strokeWidth="1.5"
                      strokeDasharray="5 5"
                      opacity="0.75"
                    />
                    <text
                      x="600"
                      y="76"
                      textAnchor="end"
                      className="fill-emerald-600 font-mono text-[10.5px] font-bold dark:fill-obs-accent-tint"
                    >
                      PG 311
                    </text>
                  </g>
                )}

                {/* Area & Smooth Bezier Line */}
                <path d={areaPath} fill="url(#landingTrendGrad)" />
                <path
                  d={curvePath}
                  fill="none"
                  stroke="#3B5BDB"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Interactive Nodes */}
                {points.map((pt, idx) => {
                  const isSelected = idx === selectedTrendIdx;
                  return (
                    <g
                      key={pt.label}
                      onClick={() => setSelectedTrendIdx(idx)}
                      onMouseEnter={() => setSelectedTrendIdx(idx)}
                      className="cursor-pointer"
                    >
                      <circle cx={pt.x} cy={pt.y} r="15" fill="transparent" />
                      {isSelected && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="9"
                          className={
                            pt.passed
                              ? 'fill-emerald-500/20 dark:fill-obs-accent/25'
                              : 'fill-[#3B5BDB]/20'
                          }
                        />
                      )}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isSelected ? 5.5 : 4}
                        strokeWidth="2.5"
                        className={
                          isSelected
                            ? pt.passed
                              ? 'fill-emerald-500 stroke-white dark:fill-obs-accent dark:stroke-obs-card'
                              : 'fill-brand stroke-white dark:stroke-obs-card'
                            : 'fill-white stroke-brand dark:fill-obs-card'
                        }
                      />
                      {isSelected && (
                        <text
                          x={pt.x}
                          y={pt.y - 12}
                          textAnchor="middle"
                          className={
                            pt.passed
                              ? 'fill-emerald-600 font-mono text-[11px] font-bold dark:fill-obs-accent-tint'
                              : 'fill-brand font-mono text-[11px] font-bold dark:fill-brand-tint'
                          }
                        >
                          {pt.score}
                        </text>
                      )}
                      <text
                        x={pt.x}
                        y="182"
                        textAnchor="middle"
                        className={
                          isSelected
                            ? 'fill-slate-900 font-mono text-[10.5px] font-bold dark:fill-obs-text'
                            : 'fill-slate-400 font-mono text-[10.5px] dark:fill-obs-text-muted'
                        }
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Bottom Active Readout Footer (matching real ScoreTrendChart) */}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/6 pt-3 text-xs dark:border-white/6">
                <div className="min-w-0 truncate text-slate-500 dark:text-obs-text-secondary">
                  <span className="tabular-nums-mono font-bold text-slate-700 dark:text-obs-text">
                    {selectedPoint.label}
                  </span>
                  <span className="mx-1.5">·</span>
                  <span>{selectedPoint.date}</span>
                  <span className="mx-1.5">·</span>
                  <strong className="font-semibold text-slate-900 dark:text-obs-text">
                    {selectedPoint.title}
                  </strong>
                  <span className="tabular-nums-mono ml-1.5 font-bold text-brand dark:text-brand-tint">
                    {selectedPoint.score}/{selectedPoint.max} ({selectedPoint.pct}%)
                  </span>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-brand dark:text-brand-tint">
                  Lihat Detail Analisis
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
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

        {/* 3 Capability Highlights inside Bank Soal & Import ZIP tab */}
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-slate-900/8 bg-white p-4 dark:border-white/8 dark:bg-obs-card">
            <div className="text-[11px] font-bold tracking-wide text-brand uppercase dark:text-brand-tint">
              Bank Soal Fleksibel
            </div>
            <h3 className="mt-1.5 text-sm font-extrabold text-slate-900 dark:text-obs-text">
              Import Excel, CSV, JSON &amp; ZIP
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-obs-text-secondary">
              Unduh template siap pakai, unggah soal massal beserta folder gambar lokal dalam 1
              arsip ZIP, lengkap dengan validasi baris demi baris.
            </p>
          </div>

          <div className="rounded-xl border border-slate-900/8 bg-white p-4 dark:border-white/8 dark:bg-obs-card">
            <div className="text-[11px] font-bold tracking-wide text-violet-600 uppercase dark:text-violet-400">
              Editor Soal Lengkap
            </div>
            <h3 className="mt-1.5 text-sm font-extrabold text-slate-900 dark:text-obs-text">
              Rumus LaTeX &amp; Paste Gambar
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-obs-text-secondary">
              Tulis rumus matematika offline dengan sintaks{' '}
              <code className="tabular-nums-mono rounded bg-light-elevated px-1 py-0.5 dark:bg-obs-elevated">
                $...$
              </code>{' '}
              (KaTeX) dan tempel gambar langsung lewat{' '}
              <code className="tabular-nums-mono rounded bg-light-elevated px-1 py-0.5 dark:bg-obs-elevated">
                Ctrl+V
              </code>{' '}
              dengan kompresi otomatis.
            </p>
          </div>

          <div className="rounded-xl border border-slate-900/8 bg-white p-4 dark:border-white/8 dark:bg-obs-card">
            <div className="text-[11px] font-bold tracking-wide text-amber-700 uppercase dark:text-amber-300">
              Analitik Mendalam
            </div>
            <h3 className="mt-1.5 text-sm font-extrabold text-slate-900 dark:text-obs-text">
              Stopwatch &amp; Latihan Custom
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-obs-text-secondary">
              Lacak durasi per soal (tercepat &amp; terlama), racik latihan custom per kategori,
              acak urutan soal/opsi, dan review pembahasan kapan saja.
            </p>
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
          <div className="landing-elevated-card mt-5 overflow-hidden rounded-2xl border border-slate-900/10 bg-white dark:border-white/10 dark:bg-obs-card">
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
