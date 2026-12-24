import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  Keyboard,
  LayoutGrid,
  Loader2,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Play,
  Sun,
  X,
} from 'lucide-react';
import { useAnimatedPresence } from '../../hooks/useAnimatedPresence';
import { useIsMobile } from '../../hooks/useIsMobile';
import { confirmDialog } from '../../stores/useConfirmStore';
import { useExamStore } from '../../stores/useExamStore';
import { usePreferencesStore } from '../../stores/usePreferencesStore';
import { toast } from '../../stores/useToastStore';
import type { ResumeExamRouteState } from '../../utils/confirmResumeSession';
import { formatCountdown } from '../../utils/formatTime';
import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { BknCatExamView } from './BknCatExamView';
import { ExamCountdownModal } from './ExamCountdownModal';
import { MobileModernExamView } from './MobileModernExamView';
import { QuestionCard } from './QuestionCard';
import { QuestionGrid } from './QuestionGrid';
import { TimerBadge } from './TimerBadge';

const SHORTCUT_LIST = [
  { keys: ['A', 'E'], sep: '–', label: 'Pilih opsi jawaban' },
  { keys: ['←', '→'], sep: '/', label: 'Pindah soal sebelumnya / berikutnya' },
  { keys: ['F'], sep: '', label: 'Tandai / hapus tanda ragu-ragu' },
  { keys: ['Backspace'], sep: '', label: 'Kosongkan jawaban soal aktif' },
  { keys: ['?'], sep: '', label: 'Buka / tutup panduan pintasan' },
];

export function ExamRunnerPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const initialRouteState = (location.state as ResumeExamRouteState | null) ?? null;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerPresence = useAnimatedPresence(drawerOpen, 300);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [countdownSeconds, setCountdownSeconds] = useState<number | null>(
    initialRouteState?.showCountdown ? 3 : null
  );
  const [countdownMode] = useState<'START' | 'RESUME'>(
    initialRouteState?.countdownMode ?? 'RESUME'
  );
  const autoResumeAfterCountdownRef = useRef(
    Boolean(initialRouteState?.autoResumeAfterCountdown)
  );
  const shortcutRef = useRef<HTMLDivElement>(null);

  const isCountingDown = countdownSeconds !== null && countdownSeconds > 0;

  const session = useExamStore((s) => s.session);
  const questions = useExamStore((s) => s.questions);
  const currentIndex = useExamStore((s) => s.currentIndex);
  const remainingSeconds = useExamStore((s) => s.remainingSeconds);
  const saveState = useExamStore((s) => s.saveState);
  const loading = useExamStore((s) => s.loading);
  const submitting = useExamStore((s) => s.submitting);
  const isPaused = useExamStore((s) => s.isPaused);

  const loadSession = useExamStore((s) => s.loadSession);
  const goToIndex = useExamStore((s) => s.goToIndex);
  const selectOption = useExamStore((s) => s.selectOption);
  const clearAnswer = useExamStore((s) => s.clearAnswer);
  const toggleFlag = useExamStore((s) => s.toggleFlag);
  const pauseExam = useExamStore((s) => s.pauseExam);
  const resumeExam = useExamStore((s) => s.resumeExam);
  const resetTickClock = useExamStore((s) => s.resetTickClock);
  const tickTimer = useExamStore((s) => s.tickTimer);
  const persistTimerNow = useExamStore((s) => s.persistTimerNow);
  const submitActiveSession = useExamStore((s) => s.submitActiveSession);
  const reset = useExamStore((s) => s.reset);

  const theme = usePreferencesStore((s) => s.theme);
  const toggleTheme = usePreferencesStore((s) => s.toggleTheme);
  const fontSize = usePreferencesStore((s) => s.fontSize);
  const cycleFontSize = usePreferencesStore((s) => s.cycleFontSize);
  const showQuestionTimer = usePreferencesStore((s) => s.showQuestionTimer);

  useEffect(() => {
    if (!sessionId) {
      navigate('/exam/setup', { replace: true });
      return;
    }

    let cancelled = false;
    void loadSession(sessionId).then((res) => {
      if (cancelled) return;
      if (res.status === 'NOT_FOUND') {
        toast.error('Sesi ujian tidak ditemukan');
        navigate('/dashboard', { replace: true });
      } else if (res.status === 'SUBMITTED') {
        if (res.autoSubmitted) {
          toast.warning(
            'Waktu ujian telah habis',
            'Sesi otomatis dikumpulkan. Berikut hasil ujian kamu.'
          );
        }
        navigate(`/history/${sessionId}`, { replace: true });
      }
    });

    return () => {
      cancelled = true;
      void persistTimerNow();
      reset();
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, [sessionId, loadSession, persistTimerNow, reset, navigate]);

  // Fullscreen sync
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Close shortcuts popover on outside click
  useEffect(() => {
    if (!shortcutsOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (shortcutRef.current && !shortcutRef.current.contains(e.target as Node)) {
        setShortcutsOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [shortcutsOpen]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      toast.info('Mode layar penuh tidak didukung browser ini');
    }
  };

  // Clear route countdown state once captured so browser refresh doesn't replay countdown
  useEffect(() => {
    if (initialRouteState?.showCountdown) {
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 3 -> 2 -> 1 readiness countdown once session is loaded
  useEffect(() => {
    if (!isCountingDown || loading || !session || questions.length === 0) return;

    const timer = window.setTimeout(() => {
      if (countdownSeconds !== null && countdownSeconds > 1) {
        setCountdownSeconds(countdownSeconds - 1);
      } else {
        setCountdownSeconds(null);
        if (autoResumeAfterCountdownRef.current && isPaused) {
          void resumeExam();
        } else {
          resetTickClock();
        }
      }
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [
    isCountingDown,
    countdownSeconds,
    loading,
    session,
    questions.length,
    isPaused,
    resumeExam,
    resetTickClock,
  ]);

  useEffect(() => {
    if (!session || session.status !== 'IN_PROGRESS' || isCountingDown) return;

    const runTick = async () => {
      const res = await tickTimer();
      if (res.autoSubmitted && res.sessionId) {
        navigate(`/history/${res.sessionId}`, { replace: true });
      }
    };

    const interval = window.setInterval(() => {
      void runTick();
    }, 500);

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        void persistTimerNow();
      } else {
        void runTick();
      }
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      void persistTimerNow();
      e.preventDefault();
      e.returnValue = '';
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [session, isCountingDown, tickTimer, persistTimerNow, navigate]);

  const handleRequestFinish = useCallback(async () => {
    if (!session) return;
    setDrawerOpen(false);
    setShortcutsOpen(false);

    const answered = questions.filter((q) => q.selectedOptionLabel !== null).length;
    const unanswered = questions.length - answered;
    const flagged = questions.filter((q) => q.isFlagged).length;
    const isBknMode = session.runnerUiMode === 'BKN_CAT';

    const summaryItems: Array<{
      label: string;
      value: number;
      tone: 'success' | 'danger' | 'warning' | 'neutral';
    }> = [
      { label: 'Terjawab', value: answered, tone: 'success' },
      { label: 'Kosong', value: unanswered, tone: unanswered > 0 ? 'danger' : 'neutral' },
    ];
    if (!isBknMode || flagged > 0) {
      summaryItems.push({
        label: 'Ragu-ragu',
        value: flagged,
        tone: flagged > 0 ? 'warning' : 'neutral',
      });
    }

    const confirmed = await confirmDialog({
      title: 'Kumpulkan Ujian Sekarang?',
      description:
        unanswered > 0 || flagged > 0
          ? isBknMode
            ? 'Masih ada soal berwarna merah (belum disimpan). Setelah dikumpulkan, jawaban tidak dapat diubah lagi.'
            : 'Masih ada soal yang belum dijawab atau ditandai ragu-ragu. Setelah dikumpulkan, jawaban tidak dapat diubah lagi.'
          : 'Semua soal sudah terjawab. Kumpulkan sekarang untuk langsung melihat skor dan pembahasan.',
      variant: unanswered > 0 || flagged > 0 ? 'warning' : 'info',
      confirmText: 'Ya, Kumpulkan',
      cancelText: 'Kembali ke Soal',
      preventBackdropClose: true,
      summaryItems,
    });

    if (!confirmed) return;

    const result = await submitActiveSession(false);
    if (result) {
      navigate(`/history/${result.id}`, { replace: true });
    }
  }, [session, questions, submitActiveSession, navigate]);

  const handleRequestExit = useCallback(async () => {
    setShortcutsOpen(false);
    const confirmed = await confirmDialog({
      title: 'Keluar dari Ruang Ujian?',
      description: isPaused
        ? 'Ujian saat ini sedang dijeda sehingga waktu berhenti sementara. Seluruh jawaban tersimpan otomatis dan bisa dilanjutkan lagi dari Dashboard.'
        : 'Perhatian: waktu ujian akan tetap berjalan di latar belakang meski kamu keluar. Seluruh jawaban sudah tersimpan otomatis dan bisa dilanjutkan selama sisa waktu masih tersedia.',
      variant: 'danger',
      confirmText: 'Keluar ke Dashboard',
      cancelText: 'Tetap di Ujian',
    });
    if (!confirmed) return;
    await persistTimerNow();
    navigate('/dashboard');
  }, [isPaused, persistTimerNow, navigate]);

  useEffect(() => {
    if (!session || questions.length === 0 || session.runnerUiMode === 'BKN_CAT' || isCountingDown) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
        return;
      }

      if (e.key === 'Escape') {
        if (shortcutsOpen) setShortcutsOpen(false);
        if (drawerOpen) setDrawerOpen(false);
        return;
      }

      if (isPaused) return;

      const activeQ = questions[currentIndex];
      if (!activeQ) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToIndex(currentIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToIndex(currentIndex - 1);
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        void toggleFlag();
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        void clearAnswer();
      } else {
        const upper = e.key.toUpperCase();
        const matchOpt = activeQ.options.find((o) => o.displayLabel === upper);
        if (matchOpt) {
          e.preventDefault();
          void selectOption(matchOpt.originalLabel);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    session,
    questions,
    currentIndex,
    drawerOpen,
    shortcutsOpen,
    isPaused,
    isCountingDown,
    goToIndex,
    toggleFlag,
    clearAnswer,
    selectOption,
  ]);

  if (loading || !session || questions.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-500 dark:text-obs-text-secondary">
          <Loader2 className="h-5 w-5 animate-spin text-brand dark:text-brand-tint" />
          Memuat ruang ujian...
        </div>
      </div>
    );
  }

  if (session.runnerUiMode === 'BKN_CAT') {
    return (
      <>
        <BknCatExamView
          session={session}
          questions={questions}
          currentIndex={currentIndex}
          remainingSeconds={remainingSeconds}
          isPaused={isPaused && !isCountingDown}
          isLocked={isCountingDown}
          submitting={submitting}
          onGoToIndex={goToIndex}
          onSaveAnswer={selectOption}
          onPause={pauseExam}
          onResume={resumeExam}
          onFinish={handleRequestFinish}
          onExit={handleRequestExit}
        />
        {isCountingDown && countdownSeconds !== null && (
          <ExamCountdownModal
            seconds={countdownSeconds}
            mode={countdownMode}
            sessionTitle={session.title}
            totalQuestions={questions.length}
            remainingSeconds={remainingSeconds}
            isBknLight
          />
        )}
      </>
    );
  }

  const activeQuestion = questions[currentIndex];
  const answeredCount = questions.filter((q) => q.selectedOptionLabel !== null).length;
  const progressPct = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  if (isMobile) {
    return (
      <>
        <MobileModernExamView
          session={session}
          questions={questions}
          currentIndex={currentIndex}
          remainingSeconds={remainingSeconds}
          saveState={saveState}
          submitting={submitting}
          isPaused={isPaused}
          isCountingDown={isCountingDown}
          theme={theme}
          fontSize={fontSize}
          showQuestionTimer={showQuestionTimer}
          onToggleTheme={toggleTheme}
          onCycleFontSize={cycleFontSize}
          onGoToIndex={goToIndex}
          onSelectOption={(label) => void selectOption(label)}
          onClearAnswer={() => void clearAnswer()}
          onToggleFlag={() => void toggleFlag()}
          onPause={() => void pauseExam()}
          onResume={() => void resumeExam()}
          onFinish={() => void handleRequestFinish()}
          onExit={() => void handleRequestExit()}
        />

        {/* 3-2-1 Readiness Countdown Overlay */}
        {isCountingDown && countdownSeconds !== null && (
          <ExamCountdownModal
            seconds={countdownSeconds}
            mode={countdownMode}
            sessionTitle={session.title}
            totalQuestions={questions.length}
            remainingSeconds={remainingSeconds}
          />
        )}
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      {/* Sticky Exam Top Bar with Progress Rail */}
      <header className="sticky top-0 z-30 border-b border-slate-900/8 bg-[#F5F7FB]/85 backdrop-blur-xl dark:border-white/8 dark:bg-obs-canvas/85">
        <div className="h-[3px] w-full overflow-hidden bg-slate-900/6 dark:bg-white/6">
          <div
            className="h-full bg-brand transition-[width] duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-2 px-3 sm:h-16 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={handleRequestExit}
              className="inline-flex h-[36px] items-center gap-1.5 rounded-[10px] border border-slate-900/10 bg-white px-3 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:bg-light-elevated dark:border-white/10 dark:bg-obs-card dark:text-obs-text dark:shadow-none dark:hover:bg-obs-elevated"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-slate-900 dark:text-obs-text">
                {session.title}
              </div>
              <div className="hidden items-center gap-2 text-[11.5px] text-slate-500 dark:text-obs-text-secondary sm:flex">
                <span className="tabular-nums-mono">
                  {answeredCount}/{questions.length} terjawab
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-obs-accent-tint">
                  {saveState === 'saving' ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" /> Menyimpan...
                    </>
                  ) : (
                    <>
                      <Check className="h-3 w-3" /> Tersimpan otomatis
                    </>
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Right Header Controls — Exact preserved order: Keyboard -> Theme -> Fullscreen -> A- A+ -> Pause -> Timer */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* 1. Keyboard Shortcuts Popover (Desktop) */}
            <div ref={shortcutRef} className="relative hidden lg:block">
              <button
                type="button"
                title="Pintasan Keyboard (?)"
                aria-label="Pintasan Keyboard"
                aria-expanded={shortcutsOpen}
                onClick={() => setShortcutsOpen((prev) => !prev)}
                className={`flex h-[38px] w-[38px] items-center justify-center rounded-[11px] border shadow-xs transition-colors dark:shadow-none ${
                  shortcutsOpen
                    ? 'border-brand bg-[#3B5BDB]/10 text-brand dark:border-brand dark:bg-[#3B5BDB]/16 dark:text-brand-tint'
                    : 'border-slate-900/10 bg-white text-slate-600 hover:bg-light-elevated hover:text-slate-900 dark:border-white/10 dark:bg-obs-card dark:text-obs-text-secondary dark:hover:bg-obs-elevated dark:hover:text-obs-text'
                }`}
              >
                <Keyboard className="h-4 w-4" />
              </button>

              {shortcutsOpen && (
                <div className="animate-modal-enter obs-overlay-shadow absolute right-0 top-12 z-40 w-72 rounded-2xl border border-slate-900/10 bg-white p-4 shadow-xl dark:border-white/12 dark:bg-obs-card">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-obs-text">
                      Pintasan Keyboard
                    </span>
                    <button
                      type="button"
                      onClick={() => setShortcutsOpen(false)}
                      className="rounded p-0.5 text-slate-400 hover:text-slate-700 dark:text-obs-text-muted dark:hover:text-obs-text"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    {SHORTCUT_LIST.map((item) => (
                      <div key={item.label} className="flex items-center justify-between gap-3">
                        <span className="text-slate-600 dark:text-obs-text-secondary">{item.label}</span>
                        <span className="inline-flex shrink-0 items-center gap-1">
                          {item.keys.map((k, i) => (
                            <span key={k} className="inline-flex items-center gap-1">
                              {i > 0 && (
                                <span className="text-[10px] text-slate-400 dark:text-obs-text-muted">
                                  {item.sep}
                                </span>
                              )}
                              <kbd className="rounded-md border border-slate-900/10 bg-light-elevated px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text">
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

            {/* 2. Theme Toggle (Dark / Light) */}
            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              className="flex h-[38px] w-[38px] items-center justify-center rounded-[11px] border border-slate-900/10 bg-white text-slate-600 shadow-xs transition-colors hover:bg-light-elevated hover:text-slate-900 dark:border-white/10 dark:bg-obs-card dark:text-obs-text-secondary dark:shadow-none dark:hover:bg-obs-elevated dark:hover:text-obs-text"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* 3. Fullscreen Toggle */}
            <button
              type="button"
              title={isFullscreen ? 'Keluar layar penuh' : 'Mode layar penuh'}
              aria-label={isFullscreen ? 'Keluar layar penuh' : 'Mode layar penuh'}
              onClick={() => void toggleFullscreen()}
              className="hidden h-[38px] w-[38px] items-center justify-center rounded-[11px] border border-slate-900/10 bg-white text-slate-600 shadow-xs transition-colors hover:bg-light-elevated hover:text-slate-900 dark:border-white/10 dark:bg-obs-card dark:text-obs-text-secondary dark:shadow-none dark:hover:bg-obs-elevated dark:hover:text-obs-text sm:flex"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>

            {/* 4. Font size adjuster (A- / A+) */}
            <div className="hidden h-[38px] items-center rounded-[11px] border border-slate-900/10 bg-white p-[3px] shadow-xs dark:border-white/10 dark:bg-obs-card dark:shadow-none sm:flex">
              <button
                type="button"
                title="Perkecil teks soal"
                onClick={() => cycleFontSize('down')}
                disabled={fontSize === 'normal'}
                className="flex h-full items-center justify-center rounded-[8px] px-2.5 text-xs font-bold text-slate-600 transition-colors hover:bg-light-elevated hover:text-slate-900 disabled:opacity-40 dark:text-obs-text-secondary dark:hover:bg-obs-elevated dark:hover:text-obs-text"
              >
                A-
              </button>
              <button
                type="button"
                title="Perbesar teks soal"
                onClick={() => cycleFontSize('up')}
                disabled={fontSize === 'xlarge'}
                className="flex h-full items-center justify-center rounded-[8px] px-2.5 text-xs font-bold text-slate-600 transition-colors hover:bg-light-elevated hover:text-slate-900 disabled:opacity-40 dark:text-obs-text-secondary dark:hover:bg-obs-elevated dark:hover:text-obs-text"
              >
                A+
              </button>
            </div>

            {/* 5. Pause button (only if allowPause enabled) */}
            {session.allowPause && (
              <button
                type="button"
                onClick={() => (isPaused ? void resumeExam() : void pauseExam())}
                title={isPaused ? 'Lanjutkan timer ujian' : 'Jeda timer sementara'}
                className={`inline-flex h-[38px] items-center gap-1.5 rounded-[11px] border px-3 text-xs font-semibold shadow-xs transition-colors dark:shadow-none ${
                  isPaused
                    ? 'border-brand bg-brand text-white'
                    : 'border-slate-900/10 bg-white text-slate-700 hover:bg-light-elevated dark:border-white/10 dark:bg-obs-card dark:text-obs-text dark:hover:bg-obs-elevated'
                }`}
              >
                {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{isPaused ? 'Lanjut' : 'Pause'}</span>
              </button>
            )}

            {/* 6. Timer Badge */}
            <TimerBadge remainingSeconds={remainingSeconds} />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative mx-auto grid w-full max-w-[1280px] flex-1 gap-6 px-3 py-5 pb-24 sm:px-6 lg:grid-cols-12 lg:py-6 lg:pb-10">
        <div className="min-w-0 lg:col-span-8">
          <QuestionCard
            question={activeQuestion}
            totalQuestions={questions.length}
            fontSize={fontSize}
            showQuestionTimer={showQuestionTimer}
            isFirst={currentIndex === 0}
            isLast={currentIndex === questions.length - 1}
            onSelectOption={(label) => void selectOption(label)}
            onClearAnswer={() => void clearAnswer()}
            onToggleFlag={() => void toggleFlag()}
            onPrev={() => goToIndex(currentIndex - 1)}
            onNext={() => goToIndex(currentIndex + 1)}
            onFinish={() => void handleRequestFinish()}
          />
        </div>

        {/* Desktop Sidebar Navigation Panel */}
        <aside className="hidden lg:col-span-4 lg:block">
          <Card className="sticky top-[88px] rounded-[20px]">
            <CardContent className="p-5">
              <QuestionGrid
                questions={questions}
                currentIndex={currentIndex}
                onSelectIndex={goToIndex}
                onFinish={() => void handleRequestFinish()}
                submitting={submitting}
              />
            </CardContent>
          </Card>
        </aside>

        {/* Pause Overlay Screen */}
        {isPaused && !isCountingDown && (
          <div className="fixed inset-0 top-14 z-30 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-md dark:bg-black/75 sm:top-16">
            <Card className="animate-modal-enter obs-overlay-shadow w-full max-w-md text-center">
              <CardContent className="p-7">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-600 dark:border-[#F59E0B]/30 dark:bg-[#F59E0B]/12 dark:text-obs-amber">
                  <Pause className="h-7 w-7" />
                </div>
                <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-obs-text">
                  Ujian Sedang Dijeda
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-obs-text-secondary">
                  Soal disembunyikan sementara dan timer berhenti di{' '}
                  <strong className="tabular-nums-mono text-slate-900 dark:text-obs-text">
                    {formatCountdown(remainingSeconds)}
                  </strong>
                  .
                </p>
                <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
                  <Button
                    size="lg"
                    icon={<Play className="h-4 w-4" />}
                    onClick={() => void resumeExam()}
                  >
                    Lanjutkan Ujian
                  </Button>
                  <Button size="lg" variant="secondary" onClick={handleRequestExit}>
                    Keluar ke Dashboard
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>

      {/* Mobile Sticky Bottom Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-900/8 bg-white/95 px-3 py-2.5 backdrop-blur-md dark:border-white/8 dark:bg-obs-sidebar/95 lg:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2">
          <button
            type="button"
            disabled={currentIndex === 0 || isPaused}
            onClick={() => goToIndex(currentIndex - 1)}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-900/10 bg-white text-slate-700 disabled:opacity-40 dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text"
            aria-label="Soal sebelumnya"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            disabled={isPaused}
            onClick={() => void toggleFlag()}
            className={`flex h-11 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold disabled:opacity-40 ${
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
            className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-900/10 bg-light-elevated px-3 text-xs font-semibold text-slate-800 disabled:opacity-40 dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text"
          >
            <LayoutGrid className="h-4 w-4 text-brand dark:text-brand-tint" />
            <span className="tabular-nums-mono">
              {answeredCount}/{questions.length}
            </span>
          </button>

          {currentIndex === questions.length - 1 ? (
            <button
              type="button"
              disabled={isPaused}
              onClick={() => void handleRequestFinish()}
              className="flex h-11 items-center justify-center rounded-xl bg-brand px-3.5 text-xs font-semibold text-white disabled:opacity-40"
            >
              Selesai
            </button>
          ) : (
            <button
              type="button"
              disabled={isPaused}
              onClick={() => goToIndex(currentIndex + 1)}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-white disabled:opacity-40"
              aria-label="Soal berikutnya"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      {/* Mobile Bottom-Sheet Drawer for Question Grid (Two-Way Slide Animation) */}
      {drawerPresence.mounted && (
        <div className="fixed inset-0 z-40 flex items-end lg:hidden">
          <div
            className={`sheet-backdrop-transition fixed inset-0 bg-slate-950/50 backdrop-blur-xs dark:bg-black/65 ${
              drawerPresence.visible ? 'opacity-100' : 'opacity-0'
            }`}
            onClick={() => setDrawerOpen(false)}
          />
          <div
            className={`sheet-panel-transition obs-overlay-shadow relative z-10 max-h-[82vh] w-full overflow-y-auto rounded-t-[24px] border-t border-slate-200 bg-white px-5 pb-5 pt-3 shadow-2xl dark:border-obs-border dark:bg-obs-card ${
              drawerPresence.visible ? 'translate-y-0' : 'translate-y-full'
            }`}
          >
            <div className="mb-2.5 flex justify-center">
              <div className="h-1 w-10 rounded-full bg-slate-300 dark:bg-white/20" />
            </div>
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900 dark:text-obs-text">
                Pilih Nomor Soal
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-obs-text-secondary dark:hover:bg-obs-elevated"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <QuestionGrid
              questions={questions}
              currentIndex={currentIndex}
              onSelectIndex={(idx) => {
                goToIndex(idx);
                setDrawerOpen(false);
              }}
              onFinish={() => void handleRequestFinish()}
              submitting={submitting}
            />
          </div>
        </div>
      )}

      {/* 3-2-1 Readiness Countdown Overlay */}
      {isCountingDown && countdownSeconds !== null && (
        <ExamCountdownModal
          seconds={countdownSeconds}
          mode={countdownMode}
          sessionTitle={session.title}
          totalQuestions={questions.length}
          remainingSeconds={remainingSeconds}
        />
      )}
    </div>
  );
}
