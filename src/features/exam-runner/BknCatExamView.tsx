import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronsRight,
  Clock,
  LayoutGrid,
  List,
  LogOut,
  Pause,
  Play,
  Save,
  X,
} from 'lucide-react';
import { detectExamDomain } from '../../constants/examCatalog';
import type { ActiveRunnerQuestion, ExamSession } from '../../db/types';
import { useAnimatedPresence } from '../../hooks/useAnimatedPresence';
import { useIsMobile } from '../../hooks/useIsMobile';
import { toast } from '../../stores/useToastStore';
import { formatCountdown } from '../../utils/formatTime';
import { QuestionImage } from '../../components/ui/QuestionImage';
import { RichMathText } from '../../components/ui/RichMathText';
import { BknCatExamMobileView } from './BknCatExamMobileView';

interface BknCatExamViewProps {
  session: ExamSession;
  questions: ActiveRunnerQuestion[];
  currentIndex: number;
  remainingSeconds: number;
  isPaused: boolean;
  isLocked?: boolean;
  submitting: boolean;
  onGoToIndex: (index: number) => void;
  onSaveAnswer: (originalLabel: string) => Promise<void>;
  onPause: () => Promise<void>;
  onResume: () => Promise<void>;
  onFinish: () => Promise<void>;
  onExit: () => Promise<void>;
}

function formatBknCategoryLabel(name: string, code: string): string {
  const cleanName = name.trim();
  const cleanCode = code.trim();
  if (!cleanCode) return cleanName;
  if (
    cleanName.toUpperCase().includes(`(${cleanCode.toUpperCase()})`) ||
    cleanName.toUpperCase() === cleanCode.toUpperCase()
  ) {
    return cleanName;
  }
  return `${cleanName} (${cleanCode})`;
}

export function BknCatExamView({
  session,
  questions,
  currentIndex,
  remainingSeconds,
  isPaused,
  isLocked = false,
  submitting,
  onGoToIndex,
  onSaveAnswer,
  onPause,
  onResume,
  onFinish,
  onExit,
}: BknCatExamViewProps) {
  const activeQuestion = questions[currentIndex];
  const isMobile = useIsMobile();
  const [draftOption, setDraftOption] = useState<string | null>(
    activeQuestion?.selectedOptionLabel ?? null
  );
  const [savingDraft, setSavingDraft] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerPresence = useAnimatedPresence(drawerOpen, 300);
  const desktopActiveBtnRef = useRef<HTMLButtonElement | null>(null);
  const interactionLocked = isPaused || isLocked;

  // Paksa color-scheme: light pada root agar scrollbar browser & panel tetap terang walau app Dark Mode
  useEffect(() => {
    const htmlEl = document.documentElement;
    const prevColorScheme = htmlEl.style.colorScheme;
    htmlEl.style.colorScheme = 'light';
    return () => {
      htmlEl.style.colorScheme = prevColorScheme;
    };
  }, []);

  // Sync draft selection whenever moving to another question or saved answer updates
  useEffect(() => {
    setDraftOption(activeQuestion?.selectedOptionLabel ?? null);
  }, [activeQuestion?.answerId, activeQuestion?.selectedOptionLabel]);

  // Keep active question number smoothly visible inside the desktop 6-column nav panel
  useEffect(() => {
    desktopActiveBtnRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [currentIndex]);

  const answeredCount = useMemo(
    () => questions.filter((q) => q.selectedOptionLabel !== null).length,
    [questions]
  );
  const progressPct = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  const domain = detectExamDomain(undefined, session.title);
  const headerTitle =
    domain === 'CPNS_SKB' ? 'Simulasi CAT SKB CPNS' : 'Simulasi CAT SKD CPNS';
  const participantLabel = session.participantName?.trim() || 'Peserta Simulasi';

  const isCriticalTime = remainingSeconds > 0 && remainingSeconds <= 60;
  const isWarningTime = remainingSeconds > 60 && remainingSeconds <= 300;

  const hasUnsavedDraft =
    draftOption !== null && draftOption !== activeQuestion?.selectedOptionLabel;
  const draftDisplayLetter = useMemo(() => {
    if (!draftOption || !activeQuestion) return null;
    return activeQuestion.options.find((o) => o.originalLabel === draftOption)?.displayLabel ?? null;
  }, [draftOption, activeQuestion]);

  const handleSaveAndContinue = useCallback(async () => {
    if (!activeQuestion || interactionLocked || submitting || savingDraft) return;
    if (!draftOption) {
      toast.warning(
        'Pilih jawaban terlebih dahulu',
        'Klik salah satu opsi A–E lalu tekan "Simpan dan Lanjutkan", atau tekan "Lewatkan".'
      );
      return;
    }

    setSavingDraft(true);
    try {
      if (draftOption !== activeQuestion.selectedOptionLabel) {
        await onSaveAnswer(draftOption);
      }
      if (currentIndex < questions.length - 1) {
        onGoToIndex(currentIndex + 1);
      } else {
        toast.success(
          'Jawaban terakhir tersimpan',
          'Periksa kembali nomor merah pada Navigasi Soal atau klik "Selesai Ujian".'
        );
      }
    } finally {
      setSavingDraft(false);
    }
  }, [
    activeQuestion,
    interactionLocked,
    submitting,
    savingDraft,
    draftOption,
    onSaveAnswer,
    currentIndex,
    questions.length,
    onGoToIndex,
  ]);

  const handleSkip = useCallback(() => {
    if (!activeQuestion || interactionLocked || submitting) return;
    // Autentik BKN: Lewatkan membuang pilihan sementara yang belum disimpan
    setDraftOption(activeQuestion.selectedOptionLabel);
    const nextIndex = currentIndex < questions.length - 1 ? currentIndex + 1 : 0;
    onGoToIndex(nextIndex);
  }, [activeQuestion, interactionLocked, submitting, currentIndex, questions.length, onGoToIndex]);

  const handleSelectNavIndex = useCallback(
    (idx: number) => {
      if (interactionLocked || submitting) return;
      onGoToIndex(idx);
      setDrawerOpen(false);
    },
    [interactionLocked, submitting, onGoToIndex]
  );

  // Keyboard shortcuts khusus mode CAT BKN:
  // A-E: pilih opsi sementara | Enter: Simpan & Lanjutkan | ArrowRight: Lewatkan | ArrowLeft: Soal sebelumnya
  useEffect(() => {
    if (!activeQuestion) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Escape') {
        if (drawerOpen) setDrawerOpen(false);
        return;
      }

      if (interactionLocked || submitting) return;

      if (e.key === 'Enter') {
        e.preventDefault();
        void handleSaveAndContinue();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleSkip();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (currentIndex > 0) {
          onGoToIndex(currentIndex - 1);
        }
      } else {
        const upper = e.key.toUpperCase();
        const matchOpt = activeQuestion.options.find((o) => o.displayLabel === upper);
        if (matchOpt) {
          e.preventDefault();
          setDraftOption(matchOpt.originalLabel);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeQuestion,
    currentIndex,
    drawerOpen,
    interactionLocked,
    submitting,
    handleSaveAndContinue,
    handleSkip,
    onGoToIndex,
  ]);

  if (!activeQuestion) return null;

  const hasOptionImages = activeQuestion.options.some((o) => Boolean(o.imageUrl));
  const categoryBadgeText = formatBknCategoryLabel(
    activeQuestion.categoryName,
    activeQuestion.categoryCode
  );

  if (isMobile) {
    return (
      <BknCatExamMobileView
        session={session}
        questions={questions}
        activeQuestion={activeQuestion}
        currentIndex={currentIndex}
        remainingSeconds={remainingSeconds}
        answeredCount={answeredCount}
        progressPct={progressPct}
        headerTitle={headerTitle}
        categoryBadgeText={categoryBadgeText}
        draftOption={draftOption}
        draftDisplayLetter={draftDisplayLetter}
        hasUnsavedDraft={hasUnsavedDraft}
        savingDraft={savingDraft}
        submitting={submitting}
        isPaused={isPaused}
        drawerMounted={drawerPresence.mounted}
        drawerVisible={drawerPresence.visible}
        onSelectDraft={setDraftOption}
        onSaveAndContinue={() => void handleSaveAndContinue()}
        onSkip={handleSkip}
        onSelectNavIndex={handleSelectNavIndex}
        onOpenDrawer={() => setDrawerOpen(true)}
        onCloseDrawer={() => setDrawerOpen(false)}
        onPause={() => void onPause()}
        onResume={() => void onResume()}
        onFinish={() => void onFinish()}
        onExit={() => void onExit()}
      />
    );
  }

  const renderNavButtons = (trackRef: boolean) => (
    <div className="grid grid-cols-6 gap-[6px]">
      {questions.map((q, idx) => {
        const isCurrent = idx === currentIndex;
        const isAnswered = q.selectedOptionLabel !== null;

        let tileClass = 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'; // Merah: belum dijawab
        if (isCurrent) {
          tileClass = 'bg-[#FACC15] text-slate-900 ring-2 ring-[#EAB308]/60 shadow-xs'; // Kuning: soal aktif
        } else if (isAnswered) {
          tileClass = 'bg-[#16A34A] text-white hover:bg-[#15803D]'; // Hijau: sudah dijawab
        }

        return (
          <button
            key={q.answerId}
            ref={trackRef && isCurrent ? desktopActiveBtnRef : undefined}
            type="button"
            disabled={isPaused}
            onClick={() => handleSelectNavIndex(idx)}
            aria-label={`Soal nomor ${q.displayOrder}, ${
              isCurrent ? 'sedang dibuka' : isAnswered ? 'sudah dijawab' : 'belum dijawab'
            }`}
            aria-current={isCurrent ? 'step' : undefined}
            className={`tabular-nums-mono flex h-[34px] items-center justify-center rounded-[6px] text-[12px] font-bold transition-transform active:scale-95 disabled:opacity-50 ${tileClass}`}
          >
            {q.displayOrder}
          </button>
        );
      })}
    </div>
  );

  const renderNavFooterControls = () => (
    <div className="space-y-2.5 border-t border-slate-200/80 bg-slate-50/70 p-3.5">
      {/* Compact BKN Color Legend */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10.5px] font-medium text-slate-600">
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-[#16A34A]" />
          Dijawab ({answeredCount})
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-[#DC2626]" />
          Belum ({questions.length - answeredCount})
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-[#FACC15] ring-1 ring-[#EAB308]" />
          Aktif
        </span>
      </div>

      {/* Action Buttons: Optional Pause + Selesai Ujian + Keluar */}
      <div className="flex flex-col gap-2">
        {session.allowPause && (
          <button
            type="button"
            onClick={() => (isPaused ? void onResume() : void onPause())}
            className={`inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
              isPaused
                ? 'border-[#0B6EFD] bg-[#0B6EFD] text-white hover:bg-[#095AD3]'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {isPaused ? 'Lanjutkan Timer' : 'Pause Timer'}
          </button>
        )}

        <button
          type="button"
          disabled={submitting}
          onClick={() => {
            setDrawerOpen(false);
            void onFinish();
          }}
          className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#16A34A] px-3 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#15803D] disabled:opacity-50"
        >
          <CheckCircle2 className="h-4 w-4" />
          {submitting ? 'Memproses...' : 'Selesai Ujian'}
        </button>

        <button
          type="button"
          disabled={submitting}
          onClick={() => {
            setDrawerOpen(false);
            void onExit();
          }}
          className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
        >
          <LogOut className="h-3.5 w-3.5" />
          Keluar
        </button>
      </div>
    </div>
  );

  return (
    <div
      style={{ colorScheme: 'light' }}
      className="flex min-h-screen flex-col bg-[#F3F5F9] text-slate-900"
    >
      {/* Authentic BKN Blue-to-Purple Gradient Header */}
      <header className="sticky top-0 z-30 bg-gradient-to-r from-[#4B75E6] via-[#5968E2] to-[#6B57D8] text-white shadow-sm">
        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-3 px-3 py-2.5 sm:px-6 sm:py-3">
          {/* Left: Title & Participant */}
          <div className="min-w-0 shrink-0">
            <div className="truncate text-[15px] font-bold leading-tight tracking-tight text-white sm:text-[18px]">
              {headerTitle}
            </div>
            <div className="mt-0.5 truncate text-[11px] font-medium text-white/85 sm:text-xs">
              Peserta: {participantLabel}
            </div>
          </div>

          {/* Center: Translucent Progress Bar Pill (Desktop / Tablet) */}
          <div className="hidden min-w-0 flex-1 max-w-[680px] rounded-xl bg-white/18 px-4 py-2 backdrop-blur-xs md:block">
            <div className="tabular-nums-mono mb-1.5 flex items-center justify-end text-[11px] font-semibold leading-none text-white/95">
              {answeredCount} / {questions.length}
            </div>
            <div className="h-[7px] w-full overflow-hidden rounded-full bg-white/85">
              <div
                className="h-full rounded-full bg-[#1570EF] transition-[width] duration-300 ease-out"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Right: Countdown Timer Pill */}
          <div
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 backdrop-blur-xs sm:px-4 sm:py-2.5 ${
              isCriticalTime
                ? 'animate-pulse bg-red-600/90 text-white shadow-xs'
                : isWarningTime
                  ? 'bg-amber-500/85 text-white'
                  : 'bg-white/20 text-white'
            }`}
            aria-label={`Sisa waktu ${formatCountdown(remainingSeconds)}`}
          >
            <Clock className="h-4 w-4 shrink-0 text-white sm:h-[18px] sm:w-[18px]" />
            <span className="tabular-nums-mono text-sm font-extrabold tracking-tight text-white sm:text-[17px]">
              {formatCountdown(remainingSeconds)}
            </span>
          </div>
        </div>

        {/* Compact Mobile Progress Bar */}
        <div className="border-t border-white/15 px-3 py-1.5 md:hidden">
          <div className="mb-1 flex items-center justify-between text-[10.5px] font-semibold text-white/90">
            <span>Progres Terjawab</span>
            <span className="tabular-nums-mono">
              {answeredCount} / {questions.length}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/80">
            <div
              className="h-full rounded-full bg-[#1570EF] transition-[width] duration-300 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </header>

      {/* 2-Column BKN Workspace: Navigation Panel LEFT, Question Card RIGHT */}
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 items-start gap-4 px-3 py-4 pb-24 sm:px-5 lg:py-4 lg:pb-6">
        {/* LEFT: Navigasi Soal (Desktop) */}
        <aside className="sticky top-[80px] hidden w-[274px] shrink-0 flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)] lg:flex xl:w-[292px]">
          <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3">
            <div className="flex items-center gap-2 text-[14px] font-bold text-slate-800">
              <List className="h-4 w-4 text-slate-700" />
              <span>Navigasi Soal</span>
            </div>
            <span className="tabular-nums-mono rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
              {answeredCount}/{questions.length}
            </span>
          </div>

          <div className="bkn-light-scroll max-h-[calc(100vh-305px)] min-h-[220px] overflow-y-auto p-3.5">
            {renderNavButtons(true)}
          </div>

          {renderNavFooterControls()}
        </aside>

        {/* RIGHT: Question Workspace Card */}
        <section className="min-w-0 flex-1 rounded-xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06)] sm:p-7">
          {/* Question Number Heading */}
          <div>
            <h1 className="tabular-nums-mono text-[20px] font-extrabold tracking-tight text-slate-900 sm:text-[22px]">
              Soal {activeQuestion.displayOrder} dari {questions.length}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-[#1570EF] px-3.5 py-1 text-xs font-bold text-white shadow-2xs">
                {categoryBadgeText}
              </span>
              {activeQuestion.selectedOptionLabel !== null && !hasUnsavedDraft && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                  Tersimpan
                </span>
              )}
              {hasUnsavedDraft && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200">
                  Pilihan {draftDisplayLetter} belum disimpan
                </span>
              )}
            </div>
          </div>

          {/* Question Stem Box with Left Blue Border */}
          <div className="mt-5 rounded-lg border-l-[4px] border-[#1570EF] bg-[#F8FAFC] px-4 py-4 sm:px-5 sm:py-5">
            <RichMathText
              as="div"
              text={activeQuestion.stem}
              className="whitespace-pre-line text-[15px] leading-[1.75] font-normal text-slate-800"
            />
            {activeQuestion.imageUrl && (
              <div className="mt-3">
                <QuestionImage
                  src={activeQuestion.imageUrl}
                  alt={`Gambar soal nomor ${activeQuestion.displayOrder}`}
                  forceLight
                />
              </div>
            )}
          </div>

          {/* Options A-E (Draft Selection Only — Saved on "Simpan dan Lanjutkan") */}
          <div
            className={hasOptionImages ? 'mt-5 grid gap-2.5 sm:grid-cols-2' : 'mt-5 space-y-2.5'}
            role="radiogroup"
            aria-label="Pilihan jawaban"
          >
            {activeQuestion.options.map((opt) => {
              const isSelected = draftOption === opt.originalLabel;
              return (
                <button
                  key={opt.displayLabel}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isPaused || submitting}
                  onClick={() => setDraftOption(opt.originalLabel)}
                  className={`group flex min-h-[54px] w-full items-start gap-3.5 rounded-lg border px-3.5 py-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1570EF] disabled:opacity-60 ${
                    isSelected
                      ? 'border-[#1570EF] bg-[#EFF6FF] ring-1 ring-[#1570EF]/25'
                      : 'border-slate-200 bg-white hover:border-[#1570EF]/45 hover:bg-slate-50/80'
                  }`}
                >
                  <span
                    className={`tabular-nums-mono mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[13px] font-bold transition-colors ${
                      isSelected
                        ? 'bg-[#1570EF] text-white'
                        : 'bg-[#F1F5F9] text-slate-800 group-hover:bg-slate-200/80'
                    }`}
                  >
                    {opt.displayLabel}
                  </span>
                  <div className="min-w-0 flex-1 space-y-2 pt-1">
                    {opt.imageUrl && (
                      <img
                        src={opt.imageUrl}
                        alt={`Pilihan ${opt.displayLabel}`}
                        className="block max-h-32 max-w-full rounded-md border border-slate-200 bg-white object-contain p-1"
                      />
                    )}
                    {opt.text && (
                      <RichMathText
                        text={opt.text}
                        className="block text-[14.5px] leading-relaxed text-slate-700"
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Bottom BKN Action Bar: Simpan dan Lanjutkan (Left) | Lewatkan (Right) */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              disabled={isPaused || submitting || savingDraft}
              onClick={() => void handleSaveAndContinue()}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0B6EFD] px-4 text-[13.5px] font-semibold text-white shadow-xs transition-colors hover:bg-[#095AD3] active:scale-[0.99] disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>Simpan dan Lanjutkan</span>
            </button>

            <button
              type="button"
              disabled={isPaused || submitting}
              onClick={handleSkip}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-4 text-[13.5px] font-semibold text-red-700 transition-colors hover:border-red-300 hover:bg-red-50 active:scale-[0.99] disabled:opacity-50"
            >
              <ChevronsRight className="h-4 w-4 text-red-600" />
              <span>Lewatkan</span>
            </button>
          </div>
        </section>

        {/* Pause Overlay Screen (Light Mode BKN Style) */}
        {isPaused && (
          <div className="fixed inset-0 top-[60px] z-30 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm sm:top-[68px]">
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-2xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-600">
                <Pause className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-slate-900">Ujian Sedang Dijeda</h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Soal disembunyikan sementara dan timer berhenti di{' '}
                <strong className="tabular-nums-mono text-slate-900">
                  {formatCountdown(remainingSeconds)}
                </strong>
                .
              </p>
              <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={() => void onResume()}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#0B6EFD] px-5 text-sm font-semibold text-white hover:bg-[#095AD3]"
                >
                  <Play className="h-4 w-4" />
                  Lanjutkan Ujian
                </button>
                <button
                  type="button"
                  onClick={() => void onExit()}
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Keluar ke Dashboard
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Sticky Bottom Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-3 py-2.5 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2">
          <button
            type="button"
            disabled={isPaused}
            onClick={() => setDrawerOpen(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-800 disabled:opacity-50"
          >
            <LayoutGrid className="h-4 w-4 text-[#1570EF]" />
            <span className="tabular-nums-mono">
              {answeredCount}/{questions.length}
            </span>
          </button>

          <button
            type="button"
            disabled={isPaused || submitting}
            onClick={handleSkip}
            className="inline-flex h-10 items-center gap-1 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 disabled:opacity-50"
          >
            <ChevronsRight className="h-3.5 w-3.5 text-red-600" />
            Lewatkan
          </button>

          <button
            type="button"
            disabled={isPaused || submitting || savingDraft}
            onClick={() => void handleSaveAndContinue()}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0B6EFD] px-3 text-xs font-semibold text-white disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            Simpan &amp; Lanjut
          </button>
        </div>
      </div>

      {/* Mobile Bottom-Sheet Drawer for BKN Navigation Grid & Controls (Two-Way Slide Animation) */}
      {drawerPresence.mounted && (
        <div className="fixed inset-0 z-40 flex items-end lg:hidden">
          <div
            className={`sheet-backdrop-transition fixed inset-0 bg-slate-950/45 backdrop-blur-xs ${
              drawerPresence.visible ? 'opacity-100' : 'opacity-0'
            }`}
            onClick={() => setDrawerOpen(false)}
          />
          <div
            className={`sheet-panel-transition relative z-10 flex max-h-[84vh] w-full flex-col overflow-hidden rounded-t-[24px] border-t border-slate-200 bg-white shadow-2xl ${
              drawerPresence.visible ? 'translate-y-0' : 'translate-y-full'
            }`}
          >
            <div className="flex justify-center pt-2.5">
              <div className="h-1 w-10 rounded-full bg-slate-300" />
            </div>
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <List className="h-4 w-4 text-slate-700" />
                <span>Navigasi Soal</span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Tutup navigasi soal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="bkn-light-scroll flex-1 overflow-y-auto p-4">{renderNavButtons(false)}</div>

            {renderNavFooterControls()}
          </div>
        </div>
      )}
    </div>
  );
}
