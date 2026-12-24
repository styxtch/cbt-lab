import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eraser,
  Flag,
  LayoutGrid,
  Loader2,
  LogOut,
  Moon,
  MoreVertical,
  Pause,
  Play,
  Sun,
  Timer,
  X,
} from 'lucide-react';
import type { ActiveRunnerQuestion, ExamSession } from '../../db/types';
import { useAnimatedPresence } from '../../hooks/useAnimatedPresence';
import type { QuestionFontSize } from '../../stores/usePreferencesStore';
import { formatCountdown, formatQuestionTimer } from '../../utils/formatTime';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { QuestionImage } from '../../components/ui/QuestionImage';
import { RichMathText } from '../../components/ui/RichMathText';
import { QuestionGrid } from './QuestionGrid';

interface MobileModernExamViewProps {
  session: ExamSession;
  questions: ActiveRunnerQuestion[];
  currentIndex: number;
  remainingSeconds: number;
  saveState: 'idle' | 'saving' | 'saved' | 'error';
  submitting: boolean;
  isPaused: boolean;
  isCountingDown: boolean;
  theme: 'light' | 'dark';
  fontSize: QuestionFontSize;
  showQuestionTimer: boolean;
  onToggleTheme: () => void;
  onCycleFontSize: (dir: 'up' | 'down') => void;
  onGoToIndex: (index: number) => void;
  onSelectOption: (originalLabel: string) => void;
  onClearAnswer: () => void;
  onToggleFlag: () => void;
  onPause: () => void;
  onResume: () => void;
  onFinish: () => void;
  onExit: () => void;
}

const STEM_SIZE_CLASS: Record<QuestionFontSize, string> = {
  normal: 'text-[15.5px] leading-[1.72]',
  large: 'text-[17.5px] leading-[1.72]',
  xlarge: 'text-[19.5px] leading-[1.72]',
};

const OPT_SIZE_CLASS: Record<QuestionFontSize, string> = {
  normal: 'text-[14.5px]',
  large: 'text-[16px]',
  xlarge: 'text-[17.5px]',
};

const FONT_SIZE_LABEL: Record<QuestionFontSize, string> = {
  normal: 'Normal',
  large: 'Besar',
  xlarge: 'Sangat Besar',
};

export function MobileModernExamView({
  session,
  questions,
  currentIndex,
  remainingSeconds,
  saveState,
  submitting,
  isPaused,
  isCountingDown,
  theme,
  fontSize,
  showQuestionTimer,
  onToggleTheme,
  onCycleFontSize,
  onGoToIndex,
  onSelectOption,
  onClearAnswer,
  onToggleFlag,
  onPause,
  onResume,
  onFinish,
  onExit,
}: MobileModernExamViewProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const drawerPresence = useAnimatedPresence(drawerOpen, 300);
  const menuPresence = useAnimatedPresence(menuOpen, 260);

  const activeQuestion = questions[currentIndex];
  if (!activeQuestion) return null;

  const answeredCount = questions.filter((q) => q.selectedOptionLabel !== null).length;
  const progressPct = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;
  const hasOptionImages = activeQuestion.options.some((o) => Boolean(o.imageUrl));

  const isCriticalTime = remainingSeconds <= 60;
  const isWarningTime = remainingSeconds > 60 && remainingSeconds <= 300;
  const timerToneClass = isCriticalTime
    ? 'border-rose-500/40 bg-rose-500/12 text-rose-700 animate-pulse dark:border-[#EF4444]/40 dark:bg-[#EF4444]/16 dark:text-[#FCA5A5]'
    : isWarningTime
      ? 'border-amber-500/40 bg-amber-500/12 text-amber-800 dark:border-[#F59E0B]/40 dark:bg-[#F59E0B]/16 dark:text-[#FBBF24]'
      : 'border-slate-900/10 bg-white text-slate-900 dark:border-white/10 dark:bg-obs-card dark:text-obs-text';

  return (
    <div className="flex min-h-screen flex-col bg-light-canvas dark:bg-obs-canvas">
      {/* Slim Sticky Mobile Header + Thin Progress Rail */}
      <header className="sticky top-0 z-30 border-b border-slate-900/8 bg-white/92 backdrop-blur-xl dark:border-white/8 dark:bg-obs-sidebar/92">
        <div className="h-[3px] w-full overflow-hidden bg-slate-900/6 dark:bg-white/6">
          <div
            className="h-full bg-brand transition-[width] duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex h-[52px] items-center justify-between gap-2 px-3">
          {/* Left: Exit + Question Counter */}
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={onExit}
              aria-label="Keluar dari ruang ujian"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-900/10 bg-light-elevated/80 text-slate-700 active:scale-95 dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              disabled={isPaused}
              onClick={() => setDrawerOpen(true)}
              className="flex min-w-0 flex-col items-start text-left disabled:opacity-50"
            >
              <div className="flex items-center gap-1.5">
                <span className="tabular-nums-mono text-[13.5px] font-extrabold leading-tight text-slate-900 dark:text-obs-text">
                  Soal {activeQuestion.displayOrder}
                  <span className="font-semibold text-slate-400 dark:text-obs-text-muted">
                    /{questions.length}
                  </span>
                </span>
                <span
                  title={saveState === 'saving' ? 'Menyimpan...' : 'Tersimpan otomatis'}
                  className="inline-flex items-center text-emerald-600 dark:text-obs-accent-tint"
                >
                  {saveState === 'saving' ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Check className="h-3 w-3" />
                  )}
                </span>
              </div>
              <span className="max-w-[140px] truncate text-[11px] font-medium text-slate-500 dark:text-obs-text-muted">
                {session.title}
              </span>
            </button>
          </div>

          {/* Right: Compact Timer + Utility Menu */}
          <div className="flex shrink-0 items-center gap-1.5">
            <div
              aria-label={`Sisa waktu ${formatCountdown(remainingSeconds)}`}
              className={`tabular-nums-mono inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-extrabold ${timerToneClass}`}
            >
              <Clock className="h-3.5 w-3.5 shrink-0 opacity-75" />
              <span>{formatCountdown(remainingSeconds)}</span>
            </div>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Pengaturan & opsi ujian"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-900/10 bg-white text-slate-600 active:scale-95 dark:border-white/10 dark:bg-obs-card dark:text-obs-text-secondary"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Borderless Full-Bleed Reading Canvas */}
      <main className="flex-1 bg-white px-4 pt-4 pb-28 dark:bg-obs-canvas">
        {/* Compact Metadata Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-slate-900/6 dark:border-white/6">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="primary" className="text-[11px]">
              {activeQuestion.categoryName}
            </Badge>
            {activeQuestion.scoringType === 'WEIGHTED_OPTION' && (
              <Badge variant="neutral" className="text-[11px]">
                Poin 1–5
              </Badge>
            )}
            {activeQuestion.isFlagged && (
              <Badge variant="warning" className="text-[11px]">
                <Flag className="h-3 w-3" /> Ragu
              </Badge>
            )}
          </div>

          {showQuestionTimer && (
            <span
              aria-label={`Durasi soal ini ${formatQuestionTimer(activeQuestion.timeSpentSeconds)}`}
              className="tabular-nums-mono inline-flex items-center gap-1 rounded-full bg-light-elevated px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-obs-elevated dark:text-obs-text-secondary"
            >
              <Timer className="h-3 w-3 text-slate-400 dark:text-obs-text-muted" />
              {formatQuestionTimer(activeQuestion.timeSpentSeconds)}
            </span>
          )}
        </div>

        {/* Question Stem & Image */}
        <RichMathText
          as="div"
          text={activeQuestion.stem}
          className={`mt-4 whitespace-pre-line font-medium text-slate-900 dark:text-obs-text ${STEM_SIZE_CLASS[fontSize]}`}
        />

        {activeQuestion.imageUrl && (
          <div className="mt-3">
            <QuestionImage
              src={activeQuestion.imageUrl}
              alt={`Gambar soal nomor ${activeQuestion.displayOrder}`}
            />
          </div>
        )}

        {/* Tactile Option Tiles */}
        <div
          className={hasOptionImages ? 'mt-5 grid grid-cols-2 gap-2.5' : 'mt-5 space-y-2.5'}
          role="radiogroup"
          aria-label="Pilihan jawaban"
        >
          {activeQuestion.options.map((opt) => {
            const selected = activeQuestion.selectedOptionLabel === opt.originalLabel;
            return (
              <button
                key={opt.displayLabel}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={isPaused}
                onClick={() => onSelectOption(opt.originalLabel)}
                className={`flex min-h-[52px] w-full items-start gap-3 rounded-2xl border-[1.5px] p-3.5 text-left transition-all duration-150 active:scale-[0.99] disabled:opacity-50 ${
                  selected
                    ? 'border-brand bg-[#3B5BDB]/10 ring-2 ring-[#3B5BDB]/14 dark:border-brand dark:bg-[#3B5BDB]/18 dark:ring-[#3B5BDB]/20'
                    : 'border-slate-900/10 bg-light-elevated/45 dark:border-white/10 dark:bg-obs-card'
                }`}
              >
                <span
                  className={`tabular-nums-mono mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-bold transition-colors ${
                    selected
                      ? 'border-brand bg-brand text-white'
                      : 'border-slate-900/10 bg-white text-slate-700 dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text-secondary'
                  }`}
                >
                  {opt.displayLabel}
                </span>
                <div className="min-w-0 flex-1 space-y-1.5 pt-0.5">
                  {opt.imageUrl && (
                    <img
                      src={opt.imageUrl}
                      alt={`Pilihan ${opt.displayLabel}`}
                      className="block max-h-28 max-w-full rounded-lg border border-slate-200 bg-white object-contain p-1 dark:border-white/10"
                    />
                  )}
                  {opt.text && (
                    <RichMathText
                      text={opt.text}
                      className={`block leading-relaxed text-slate-800 dark:text-obs-text ${OPT_SIZE_CLASS[fontSize]}`}
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Inline Clear Answer Action (only when an option is selected) */}
        {activeQuestion.selectedOptionLabel && (
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              disabled={isPaused}
              onClick={onClearAnswer}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-500 transition-colors hover:bg-light-elevated hover:text-slate-800 disabled:opacity-40 dark:text-obs-text-secondary dark:hover:bg-obs-elevated dark:hover:text-obs-text"
            >
              <Eraser className="h-3.5 w-3.5" />
              Kosongkan jawaban
            </button>
          </div>
        )}

        {/* Pause Overlay Screen */}
        {isPaused && !isCountingDown && (
          <div className="fixed inset-0 top-[55px] z-30 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-md dark:bg-black/75">
            <Card className="animate-modal-enter obs-overlay-shadow w-full max-w-sm text-center">
              <CardContent className="p-6">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-600 dark:border-[#F59E0B]/30 dark:bg-[#F59E0B]/12 dark:text-obs-amber">
                  <Pause className="h-6 w-6" />
                </div>
                <h2 className="mt-3.5 text-lg font-bold text-slate-900 dark:text-obs-text">
                  Ujian Sedang Dijeda
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-obs-text-secondary">
                  Soal disembunyikan sementara dan timer berhenti di{' '}
                  <strong className="tabular-nums-mono text-slate-900 dark:text-obs-text">
                    {formatCountdown(remainingSeconds)}
                  </strong>
                  .
                </p>
                <div className="mt-5 flex flex-col gap-2">
                  <Button
                    size="lg"
                    className="w-full"
                    icon={<Play className="h-4 w-4" />}
                    onClick={onResume}
                  >
                    Lanjutkan Ujian
                  </Button>
                  <Button size="lg" variant="secondary" className="w-full" onClick={onExit}>
                    Keluar ke Dashboard
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>

      {/* Ergonomic Mobile Sticky Bottom Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-900/8 bg-white/95 px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] backdrop-blur-md dark:border-white/8 dark:bg-obs-sidebar/95">
        <div className="mx-auto flex max-w-lg items-center gap-2">
          <button
            type="button"
            disabled={currentIndex === 0 || isPaused}
            onClick={() => onGoToIndex(currentIndex - 1)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-900/10 bg-white text-slate-700 active:scale-95 disabled:opacity-40 dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text"
            aria-label="Soal sebelumnya"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            disabled={isPaused}
            onClick={onToggleFlag}
            className={`flex h-11 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold active:scale-95 disabled:opacity-40 ${
              activeQuestion.isFlagged
                ? 'border-amber-500 bg-amber-400 text-slate-950 dark:border-obs-amber dark:bg-obs-amber dark:text-slate-950'
                : 'border-slate-900/10 bg-white text-slate-700 dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text'
            }`}
          >
            <Flag className="h-4 w-4" />
            Ragu
          </button>

          <button
            type="button"
            disabled={isPaused}
            onClick={() => setDrawerOpen(true)}
            className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-900/10 bg-light-elevated px-3 text-xs font-bold text-slate-800 active:scale-[0.98] disabled:opacity-40 dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text"
          >
            <LayoutGrid className="h-4 w-4 text-brand dark:text-brand-tint" />
            <span className="tabular-nums-mono">
              {answeredCount}/{questions.length}
            </span>
          </button>

          {currentIndex === questions.length - 1 ? (
            <button
              type="button"
              disabled={isPaused || submitting}
              onClick={onFinish}
              className="flex h-11 shrink-0 items-center justify-center rounded-xl bg-brand px-4 text-xs font-bold text-white active:scale-95 disabled:opacity-40"
            >
              Selesai
            </button>
          ) : (
            <button
              type="button"
              disabled={isPaused}
              onClick={() => onGoToIndex(currentIndex + 1)}
              className="flex h-11 shrink-0 items-center justify-center gap-1 rounded-xl bg-brand px-3.5 text-xs font-bold text-white active:scale-95 disabled:opacity-40"
              aria-label="Soal berikutnya"
            >
              <span>Lanjut</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Bottom Sheet: Question Grid */}
      {drawerPresence.mounted && (
        <div className="fixed inset-0 z-40 flex items-end">
          <div
            className={`sheet-backdrop-transition fixed inset-0 bg-slate-950/50 backdrop-blur-xs dark:bg-black/65 ${
              drawerPresence.visible ? 'opacity-100' : 'opacity-0'
            }`}
            onClick={() => setDrawerOpen(false)}
          />
          <div
            className={`sheet-panel-transition obs-overlay-shadow relative z-10 max-h-[84vh] w-full overflow-y-auto rounded-t-[24px] border-t border-slate-200 bg-white px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl dark:border-obs-border dark:bg-obs-card ${
              drawerPresence.visible ? 'translate-y-0' : 'translate-y-full'
            }`}
          >
            <div className="mb-2.5 flex justify-center">
              <div className="h-1 w-10 rounded-full bg-slate-300 dark:bg-white/20" />
            </div>
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 dark:text-obs-text">
                Navigasi Nomor Soal
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Tutup navigasi soal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-obs-text-secondary dark:hover:bg-obs-elevated"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <QuestionGrid
              questions={questions}
              currentIndex={currentIndex}
              onSelectIndex={(idx) => {
                onGoToIndex(idx);
                setDrawerOpen(false);
              }}
              onFinish={() => {
                setDrawerOpen(false);
                onFinish();
              }}
              submitting={submitting}
            />
          </div>
        </div>
      )}

      {/* Bottom Sheet: Mobile Exam Options Menu (Font Size, Theme, Pause, Clear, Exit) */}
      {menuPresence.mounted && (
        <div className="fixed inset-0 z-40 flex items-end">
          <div
            className={`sheet-backdrop-transition fixed inset-0 bg-slate-950/50 backdrop-blur-xs dark:bg-black/65 ${
              menuPresence.visible ? 'opacity-100' : 'opacity-0'
            }`}
            onClick={() => setMenuOpen(false)}
          />
          <div
            className={`sheet-panel-transition obs-overlay-shadow relative z-10 w-full rounded-t-[24px] border-t border-slate-200 bg-white px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl dark:border-obs-border dark:bg-obs-card ${
              menuPresence.visible ? 'translate-y-0' : 'translate-y-full'
            }`}
          >
            <div className="mb-3 flex justify-center">
              <div className="h-1 w-10 rounded-full bg-slate-300 dark:bg-white/20" />
            </div>

            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-slate-900 dark:text-obs-text">
                  {session.title}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-obs-text-secondary">
                  {answeredCount}/{questions.length} terjawab · Tersimpan otomatis
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Tutup menu ujian"
                className="rounded-lg p-1.5 text-slate-500 dark:text-obs-text-secondary"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {/* Font Size Adjuster */}
              <div className="flex items-center justify-between rounded-2xl border border-slate-900/8 bg-light-elevated/70 px-3.5 py-2.5 dark:border-white/8 dark:bg-obs-elevated">
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-obs-text">
                    Ukuran Teks Soal
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-obs-text-secondary">
                    {FONT_SIZE_LABEL[fontSize]}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={fontSize === 'normal'}
                    onClick={() => onCycleFontSize('down')}
                    className="flex h-9 w-11 items-center justify-center rounded-xl border border-slate-900/10 bg-white text-xs font-extrabold text-slate-700 disabled:opacity-40 dark:border-white/10 dark:bg-obs-card dark:text-obs-text"
                  >
                    A-
                  </button>
                  <button
                    type="button"
                    disabled={fontSize === 'xlarge'}
                    onClick={() => onCycleFontSize('up')}
                    className="flex h-9 w-11 items-center justify-center rounded-xl border border-slate-900/10 bg-white text-xs font-extrabold text-slate-700 disabled:opacity-40 dark:border-white/10 dark:bg-obs-card dark:text-obs-text"
                  >
                    A+
                  </button>
                </div>
              </div>

              {/* Theme Toggle */}
              <button
                type="button"
                onClick={onToggleTheme}
                className="flex w-full items-center justify-between rounded-2xl border border-slate-900/8 bg-light-elevated/70 px-3.5 py-3 text-left text-xs font-bold text-slate-800 dark:border-white/8 dark:bg-obs-elevated dark:text-obs-text"
              >
                <span className="inline-flex items-center gap-2.5">
                  {theme === 'dark' ? (
                    <Sun className="h-4 w-4 text-amber-400" />
                  ) : (
                    <Moon className="h-4 w-4 text-brand" />
                  )}
                  <span>{theme === 'dark' ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}</span>
                </span>
              </button>

              {/* Pause Toggle (if enabled) */}
              {session.allowPause && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    if (isPaused) onResume();
                    else onPause();
                  }}
                  className="flex w-full items-center justify-between rounded-2xl border border-slate-900/8 bg-light-elevated/70 px-3.5 py-3 text-left text-xs font-bold text-slate-800 dark:border-white/8 dark:bg-obs-elevated dark:text-obs-text"
                >
                  <span className="inline-flex items-center gap-2.5">
                    {isPaused ? (
                      <Play className="h-4 w-4 text-brand dark:text-brand-tint" />
                    ) : (
                      <Pause className="h-4 w-4 text-amber-600 dark:text-obs-amber" />
                    )}
                    <span>{isPaused ? 'Lanjutkan Timer Ujian' : 'Jeda Timer Sementara'}</span>
                  </span>
                </button>
              )}

              {/* Clear Answer */}
              {activeQuestion.selectedOptionLabel && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onClearAnswer();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-2xl border border-slate-900/8 bg-light-elevated/70 px-3.5 py-3 text-left text-xs font-bold text-slate-800 dark:border-white/8 dark:bg-obs-elevated dark:text-obs-text"
                >
                  <Eraser className="h-4 w-4 text-slate-500 dark:text-obs-text-secondary" />
                  <span>Kosongkan Jawaban Soal Ini</span>
                </button>
              )}

              {/* Exit Exam */}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onExit();
                }}
                className="flex w-full items-center gap-2.5 rounded-2xl border border-rose-500/20 bg-rose-500/8 px-3.5 py-3 text-left text-xs font-bold text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/12 dark:text-rose-300"
              >
                <LogOut className="h-4 w-4" />
                <span>Keluar ke Dashboard</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
