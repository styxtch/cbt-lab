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
import type { ActiveRunnerQuestion, ExamSession } from '../../db/types';
import { formatCountdown } from '../../utils/formatTime';
import { QuestionImage } from '../../components/ui/QuestionImage';
import { RichMathText } from '../../components/ui/RichMathText';

interface BknCatExamMobileViewProps {
  session: ExamSession;
  questions: ActiveRunnerQuestion[];
  activeQuestion: ActiveRunnerQuestion;
  currentIndex: number;
  remainingSeconds: number;
  answeredCount: number;
  progressPct: number;
  headerTitle: string;
  categoryBadgeText: string;
  draftOption: string | null;
  draftDisplayLetter: string | null;
  hasUnsavedDraft: boolean;
  savingDraft: boolean;
  submitting: boolean;
  isPaused: boolean;
  drawerMounted: boolean;
  drawerVisible: boolean;
  onSelectDraft: (originalLabel: string) => void;
  onSaveAndContinue: () => void;
  onSkip: () => void;
  onSelectNavIndex: (index: number) => void;
  onOpenDrawer: () => void;
  onCloseDrawer: () => void;
  onPause: () => void;
  onResume: () => void;
  onFinish: () => void;
  onExit: () => void;
}

export function BknCatExamMobileView({
  session,
  questions,
  activeQuestion,
  currentIndex,
  remainingSeconds,
  answeredCount,
  progressPct,
  headerTitle,
  categoryBadgeText,
  draftOption,
  draftDisplayLetter,
  hasUnsavedDraft,
  savingDraft,
  submitting,
  isPaused,
  drawerMounted,
  drawerVisible,
  onSelectDraft,
  onSaveAndContinue,
  onSkip,
  onSelectNavIndex,
  onOpenDrawer,
  onCloseDrawer,
  onPause,
  onResume,
  onFinish,
  onExit,
}: BknCatExamMobileViewProps) {
  const isCriticalTime = remainingSeconds > 0 && remainingSeconds <= 60;
  const isWarningTime = remainingSeconds > 60 && remainingSeconds <= 300;
  const hasOptionImages = activeQuestion.options.some((o) => Boolean(o.imageUrl));
  const isLastQuestion = currentIndex === questions.length - 1;
  const canFinishDirectly =
    isLastQuestion && activeQuestion.selectedOptionLabel !== null && !hasUnsavedDraft;

  return (
    <div
      style={{ colorScheme: 'light' }}
      className="flex min-h-screen flex-col bg-white text-slate-900"
    >
      {/* Compact 1-Tier BKN Gradient Header + Flush Progress Rail */}
      <header className="sticky top-0 z-30 bg-gradient-to-r from-[#4B75E6] via-[#5968E2] to-[#6B57D8] text-white shadow-xs">
        <div className="flex h-[54px] items-center justify-between gap-2.5 px-3.5">
          <button
            type="button"
            disabled={isPaused}
            onClick={onOpenDrawer}
            className="min-w-0 text-left disabled:opacity-60"
          >
            <div className="truncate text-[14px] font-bold leading-tight tracking-tight text-white">
              {headerTitle}
            </div>
            <div className="tabular-nums-mono mt-0.5 text-[11px] font-semibold text-white/85">
              Soal {activeQuestion.displayOrder}/{questions.length} · {answeredCount} dijawab
            </div>
          </button>

          <div
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 backdrop-blur-xs ${
              isCriticalTime
                ? 'animate-pulse bg-red-600/95 text-white'
                : isWarningTime
                  ? 'bg-amber-500/90 text-white'
                  : 'bg-white/20 text-white'
            }`}
            aria-label={`Sisa waktu ${formatCountdown(remainingSeconds)}`}
          >
            <Clock className="h-3.5 w-3.5 shrink-0 text-white" />
            <span className="tabular-nums-mono text-xs font-extrabold tracking-tight text-white">
              {formatCountdown(remainingSeconds)}
            </span>
          </div>
        </div>

        {/* Flush 3px Progress Rail */}
        <div className="h-[3px] w-full bg-white/30">
          <div
            className="h-full bg-[#93C5FD] transition-[width] duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Full-Bleed Borderless Question Workspace (No Duplicate Action Buttons) */}
      <main className="flex-1 px-4 pt-4 pb-28">
        {/* Compact Category & Save Status Row */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center rounded-full bg-[#1570EF] px-3 py-0.5 text-[11px] font-bold text-white">
            {categoryBadgeText}
          </span>
          {activeQuestion.selectedOptionLabel !== null && !hasUnsavedDraft && (
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
              Tersimpan
            </span>
          )}
          {hasUnsavedDraft && (
            <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200">
              Opsi {draftDisplayLetter} belum disimpan
            </span>
          )}
        </div>

        {/* Stem Box with Iconic BKN Blue Left Border */}
        <div className="mt-3.5 rounded-xl border-l-[4px] border-[#1570EF] bg-[#F8FAFC] px-3.5 py-3.5">
          <RichMathText
            as="div"
            text={activeQuestion.stem}
            className="whitespace-pre-line text-[14.5px] leading-[1.72] font-normal text-slate-800"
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

        {/* Options A-E */}
        <div
          className={hasOptionImages ? 'mt-4 grid grid-cols-2 gap-2.5' : 'mt-4 space-y-2.5'}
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
                onClick={() => onSelectDraft(opt.originalLabel)}
                className={`flex min-h-[50px] w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-all active:scale-[0.99] disabled:opacity-60 ${
                  isSelected
                    ? 'border-[#1570EF] bg-[#EFF6FF] ring-1 ring-[#1570EF]/25'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <span
                  className={`tabular-nums-mono mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition-colors ${
                    isSelected ? 'bg-[#1570EF] text-white' : 'bg-[#F1F5F9] text-slate-800'
                  }`}
                >
                  {opt.displayLabel}
                </span>
                <div className="min-w-0 flex-1 space-y-1.5 pt-0.5">
                  {opt.imageUrl && (
                    <img
                      src={opt.imageUrl}
                      alt={`Pilihan ${opt.displayLabel}`}
                      className="block max-h-28 max-w-full rounded-md border border-slate-200 bg-white object-contain p-1"
                    />
                  )}
                  {opt.text && (
                    <RichMathText
                      text={opt.text}
                      className="block text-[14px] leading-relaxed text-slate-700"
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Pause Overlay Screen */}
        {isPaused && (
          <div className="fixed inset-0 top-[57px] z-30 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xl">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-600">
                <Pause className="h-6 w-6" />
              </div>
              <h2 className="mt-3.5 text-lg font-bold text-slate-900">Ujian Sedang Dijeda</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Soal disembunyikan sementara dan timer berhenti di{' '}
                <strong className="tabular-nums-mono text-slate-900">
                  {formatCountdown(remainingSeconds)}
                </strong>
                .
              </p>
              <div className="mt-5 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={onResume}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0B6EFD] px-5 text-sm font-semibold text-white"
                >
                  <Play className="h-4 w-4" />
                  Lanjutkan Ujian
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="inline-flex h-10 w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700"
                >
                  Keluar ke Dashboard
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Single Ergonomic Sticky Bottom Thumb Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] backdrop-blur-md">
        <div className="mx-auto flex max-w-lg items-center gap-2">
          <button
            type="button"
            disabled={isPaused}
            onClick={onOpenDrawer}
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-800 active:scale-95 disabled:opacity-50"
          >
            <LayoutGrid className="h-4 w-4 text-[#1570EF]" />
            <span className="tabular-nums-mono">
              {answeredCount}/{questions.length}
            </span>
          </button>

          <button
            type="button"
            disabled={isPaused || submitting}
            onClick={onSkip}
            className="inline-flex h-11 shrink-0 items-center gap-1 rounded-xl border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 active:scale-95 disabled:opacity-50"
          >
            <ChevronsRight className="h-3.5 w-3.5 text-red-600" />
            Lewatkan
          </button>

          {canFinishDirectly ? (
            <button
              type="button"
              disabled={isPaused || submitting}
              onClick={onFinish}
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-3 text-xs font-bold text-white shadow-xs active:scale-[0.98] disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{submitting ? 'Memproses...' : 'Selesai Ujian'}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={isPaused || submitting || savingDraft}
              onClick={onSaveAndContinue}
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B6EFD] px-3 text-xs font-bold text-white shadow-xs active:scale-[0.98] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{isLastQuestion ? 'Simpan Jawaban' : 'Simpan & Lanjut'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom Sheet: BKN Navigation Grid & Controls */}
      {drawerMounted && (
        <div className="fixed inset-0 z-40 flex items-end">
          <div
            className={`sheet-backdrop-transition fixed inset-0 bg-slate-950/45 backdrop-blur-xs ${
              drawerVisible ? 'opacity-100' : 'opacity-0'
            }`}
            onClick={onCloseDrawer}
          />
          <div
            className={`sheet-panel-transition relative z-10 flex max-h-[84vh] w-full flex-col overflow-hidden rounded-t-[24px] border-t border-slate-200 bg-white shadow-2xl ${
              drawerVisible ? 'translate-y-0' : 'translate-y-full'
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
                onClick={onCloseDrawer}
                aria-label="Tutup navigasi soal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="bkn-light-scroll flex-1 overflow-y-auto p-4">
              <div className="grid grid-cols-6 gap-[6px]">
                {questions.map((q, idx) => {
                  const isCurrent = idx === currentIndex;
                  const isAnswered = q.selectedOptionLabel !== null;

                  let tileClass = 'bg-[#DC2626] text-white';
                  if (isCurrent) {
                    tileClass = 'bg-[#FACC15] text-slate-900 ring-2 ring-[#EAB308]/60 shadow-xs';
                  } else if (isAnswered) {
                    tileClass = 'bg-[#16A34A] text-white';
                  }

                  return (
                    <button
                      key={q.answerId}
                      type="button"
                      disabled={isPaused}
                      onClick={() => onSelectNavIndex(idx)}
                      aria-label={`Soal nomor ${q.displayOrder}, ${
                        isCurrent ? 'sedang dibuka' : isAnswered ? 'sudah dijawab' : 'belum dijawab'
                      }`}
                      aria-current={isCurrent ? 'step' : undefined}
                      className={`tabular-nums-mono flex h-[36px] items-center justify-center rounded-[7px] text-xs font-bold transition-transform active:scale-95 disabled:opacity-50 ${tileClass}`}
                    >
                      {q.displayOrder}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5 border-t border-slate-200/80 bg-slate-50/70 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-medium text-slate-600">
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

              <div className="flex flex-col gap-2">
                {session.allowPause && (
                  <button
                    type="button"
                    onClick={() => {
                      onCloseDrawer();
                      if (isPaused) onResume();
                      else onPause();
                    }}
                    className={`inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${
                      isPaused
                        ? 'border-[#0B6EFD] bg-[#0B6EFD] text-white'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                    {isPaused ? 'Lanjutkan Timer' : 'Pause Timer'}
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      onCloseDrawer();
                      onExit();
                    }}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 disabled:opacity-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Keluar
                  </button>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      onCloseDrawer();
                      onFinish();
                    }}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] px-3 text-xs font-bold text-white shadow-xs disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {submitting ? 'Memproses...' : 'Selesai'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
