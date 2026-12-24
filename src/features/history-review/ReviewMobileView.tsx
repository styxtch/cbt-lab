import type { ReactNode } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  LayoutGrid,
  Lightbulb,
  MinusCircle,
  Star,
  Timer,
  X,
  XCircle,
} from 'lucide-react';
import type { ExamSession, SessionAnswer } from '../../db/types';
import { formatDurationReadable } from '../../utils/formatTime';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { QuestionImage } from '../../components/ui/QuestionImage';
import { RichMathText } from '../../components/ui/RichMathText';

const DISPLAY_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

interface ReviewMobileViewProps {
  session: ExamSession;
  filteredAnswers: SessionAnswer[];
  currentIdx: number;
  currentAnswer: SessionAnswer | null;
  filterLabel: string;
  stemFontClass: string;
  drawerMounted: boolean;
  drawerVisible: boolean;
  renderGridPanel: (closeOnPick: boolean) => ReactNode;
  getAnswerOutcome: (answer: SessionAnswer) => 'CORRECT' | 'PARTIAL' | 'WRONG' | 'EMPTY';
  onBackToScorecard: () => void;
  onResetFilters: () => void;
  onPrev: () => void;
  onNext: () => void;
  onOpenDrawer: () => void;
  onCloseDrawer: () => void;
}

export function ReviewMobileView({
  session,
  filteredAnswers,
  currentIdx,
  currentAnswer,
  filterLabel,
  stemFontClass,
  drawerMounted,
  drawerVisible,
  renderGridPanel,
  getAnswerOutcome,
  onBackToScorecard,
  onResetFilters,
  onPrev,
  onNext,
  onOpenDrawer,
  onCloseDrawer,
}: ReviewMobileViewProps) {
  return (
    <div className="space-y-3.5 pb-16">
      {/* Compact Header Strip */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToScorecard}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-900/10 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 active:scale-95 dark:border-white/10 dark:bg-obs-card dark:text-obs-text"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Hasil
        </button>

        <div className="min-w-0 flex-1 text-center">
          <div className="truncate text-xs font-bold text-slate-900 dark:text-obs-text">
            {session.title}
          </div>
          <div className="tabular-nums-mono text-[11px] font-semibold text-slate-500 dark:text-obs-text-muted">
            Skor {session.totalScore}/{session.maxPossibleScore} · {filterLabel}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenDrawer}
          aria-label="Filter dan navigasi nomor review"
          className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-900/10 bg-white px-2.5 text-xs font-bold text-brand active:scale-95 dark:border-white/10 dark:bg-obs-card dark:text-brand-tint"
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          <span className="tabular-nums-mono">{filteredAnswers.length}</span>
        </button>
      </div>

      {/* Main Question Review Surface */}
      {!currentAnswer ? (
        <EmptyState
          icon={<CheckCircle2 className="h-6 w-6 text-emerald-500 dark:text-obs-accent-tint" />}
          title="Tidak ada soal pada filter ini"
          description="Ubah filter untuk melihat soal lainnya."
          action={
            <Button variant="secondary" onClick={onResetFilters}>
              Tampilkan Semua Soal
            </Button>
          }
        />
      ) : (
        (() => {
          const snap = currentAnswer.questionSnapshot;
          const outcome = getAnswerOutcome(currentAnswer);
          const isWeighted = snap.scoringType === 'WEIGHTED_OPTION';
          const maxWeight = isWeighted
            ? Math.max(...snap.options.map((o) => o.scoreWeight ?? 0), 0)
            : snap.correctScore;

          const optMap = new Map(snap.options.map((o) => [o.label, o]));
          const orderedLabels =
            currentAnswer.optionOrder.length > 0
              ? currentAnswer.optionOrder
              : snap.options.map((o) => o.label);

          return (
            <div className="surface-card -mx-4 border-y border-slate-900/8 bg-white px-4 py-4 dark:border-white/8 dark:bg-obs-card">
              {/* Top Meta & Outcome */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/6 pb-3 dark:border-white/6">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="tabular-nums-mono text-sm font-extrabold text-slate-900 dark:text-obs-text">
                    No. {currentAnswer.displayOrder}
                  </span>
                  <Badge variant="primary" className="text-[10.5px]">
                    {snap.categoryName}
                  </Badge>
                  {currentAnswer.isFlagged && (
                    <Badge variant="warning" className="text-[10.5px]">
                      <Flag className="h-3 w-3" /> Ragu
                    </Badge>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(currentAnswer.timeSpentSeconds ?? 0) > 0 && (
                    <span className="tabular-nums-mono inline-flex items-center gap-1 rounded-full bg-light-elevated px-2 py-0.5 text-[10.5px] font-semibold text-slate-600 dark:bg-obs-elevated dark:text-obs-text-secondary">
                      <Timer className="h-3 w-3 text-slate-400 dark:text-obs-accent-tint" />
                      {formatDurationReadable(currentAnswer.timeSpentSeconds)}
                    </span>
                  )}
                  {outcome === 'CORRECT' && (
                    <Badge variant="success" className="text-[10.5px]">
                      <CheckCircle2 className="h-3 w-3" />
                      {isWeighted ? 'Maks' : 'Benar'} ({(currentAnswer.scoreEarned ?? 0) >= 0 ? '+' : ''}
                      {currentAnswer.scoreEarned ?? 0})
                    </Badge>
                  )}
                  {outcome === 'WRONG' && (
                    <Badge variant="danger" className="text-[10.5px]">
                      <XCircle className="h-3 w-3" /> Salah ({currentAnswer.scoreEarned ?? 0})
                    </Badge>
                  )}
                  {outcome === 'PARTIAL' && (
                    <Badge variant="warning" className="text-[10.5px]">
                      +{currentAnswer.scoreEarned ?? 0}/{maxWeight}
                    </Badge>
                  )}
                  {outcome === 'EMPTY' && (
                    <Badge variant="neutral" className="text-[10.5px]">
                      <MinusCircle className="h-3 w-3" /> Kosong (0)
                    </Badge>
                  )}
                </div>
              </div>

              {/* Question Stem & Optional Image */}
              <RichMathText
                as="div"
                text={snap.stem}
                className={`mt-4 whitespace-pre-line font-medium text-slate-900 dark:text-obs-text ${stemFontClass}`}
              />

              {snap.imageUrl && (
                <div className="mt-3">
                  <QuestionImage
                    src={snap.imageUrl}
                    alt={`Gambar soal nomor ${currentAnswer.displayOrder}`}
                  />
                </div>
              )}

              {/* Options */}
              <div className="mt-4 space-y-2">
                {orderedLabels.map((origLabel, idx) => {
                  const opt = optMap.get(origLabel);
                  if (!opt) return null;
                  const displayLabel = DISPLAY_LABELS[idx] ?? opt.label;
                  const isUserChoice = currentAnswer.selectedOptionLabel === opt.label;
                  const isBestOption = isWeighted
                    ? (opt.scoreWeight ?? 0) === maxWeight && maxWeight > 0
                    : Boolean(opt.isCorrect);

                  let tileStyle =
                    'border-slate-900/10 bg-light-elevated/45 dark:border-white/10 dark:bg-obs-elevated/55';
                  let letterStyle =
                    'border-slate-900/12 bg-white text-slate-700 dark:border-white/12 dark:bg-obs-card dark:text-obs-text-secondary';

                  if (isBestOption) {
                    tileStyle =
                      'border-emerald-400 bg-emerald-50/80 dark:border-[#10B981]/45 dark:bg-[#10B981]/12';
                    letterStyle =
                      'border-emerald-600 bg-emerald-600 text-white dark:border-obs-accent dark:bg-obs-accent dark:text-obs-canvas';
                  } else if (isUserChoice && !isWeighted) {
                    tileStyle =
                      'border-rose-400 bg-rose-50/80 dark:border-[#EF4444]/45 dark:bg-[#EF4444]/12';
                    letterStyle =
                      'border-rose-600 bg-rose-600 text-white dark:border-obs-danger dark:bg-obs-danger dark:text-white';
                  } else if (isUserChoice && isWeighted) {
                    tileStyle =
                      'border-amber-400 bg-amber-50/80 dark:border-[#F59E0B]/45 dark:bg-[#F59E0B]/12';
                    letterStyle =
                      'border-amber-500 bg-amber-500 text-slate-950 dark:border-obs-amber dark:bg-obs-amber dark:text-obs-canvas';
                  }

                  return (
                    <div key={opt.label} className={`rounded-2xl border p-3 ${tileStyle}`}>
                      <div className="flex items-start gap-2.5">
                        <span
                          className={`tabular-nums-mono mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-[11px] font-bold ${letterStyle}`}
                        >
                          {displayLabel}
                        </span>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          {opt.imageUrl && (
                            <img
                              src={opt.imageUrl}
                              alt={`Gambar opsi ${displayLabel}`}
                              className="block max-h-24 max-w-full rounded-lg border border-slate-200 bg-white object-contain p-1 dark:border-obs-border"
                            />
                          )}
                          {opt.text && (
                            <RichMathText
                              text={opt.text}
                              className="block text-[13.5px] leading-relaxed text-slate-800 dark:text-obs-text"
                            />
                          )}

                          <div className="flex flex-wrap items-center gap-1 pt-0.5">
                            {isWeighted ? (
                              <>
                                {isUserChoice && (
                                  <Badge variant="primary" className="px-1.5 py-0 text-[10px]">
                                    Pilihanmu
                                  </Badge>
                                )}
                                <Badge
                                  variant={isBestOption ? 'success' : 'neutral'}
                                  className="px-1.5 py-0 text-[10px]"
                                >
                                  {isBestOption && <Star className="h-2.5 w-2.5" />}
                                  +{opt.scoreWeight ?? 0} poin
                                </Badge>
                              </>
                            ) : (
                              <>
                                {isUserChoice && isBestOption && (
                                  <Badge variant="success" className="px-1.5 py-0 text-[10px]">
                                    <CheckCircle2 className="h-2.5 w-2.5" /> Pilihanmu (Benar)
                                  </Badge>
                                )}
                                {isUserChoice && !isBestOption && (
                                  <Badge variant="danger" className="px-1.5 py-0 text-[10px]">
                                    <XCircle className="h-2.5 w-2.5" /> Pilihanmu
                                  </Badge>
                                )}
                                {!isUserChoice && isBestOption && (
                                  <Badge variant="success" className="px-1.5 py-0 text-[10px]">
                                    <CheckCircle2 className="h-2.5 w-2.5" /> Kunci Jawaban
                                  </Badge>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Explanation Box */}
              <div className="mt-4 rounded-2xl border border-blue-200/80 bg-blue-50/70 p-3.5 dark:border-obs-border dark:bg-obs-elevated">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-blue-700 dark:text-obs-accent-tint">
                  <Lightbulb className="h-3.5 w-3.5" />
                  Pembahasan
                </div>
                <RichMathText
                  as="p"
                  text={snap.explanation || 'Belum ada catatan pembahasan tertulis untuk soal ini.'}
                  className="mt-1.5 whitespace-pre-line text-[13.5px] leading-relaxed text-slate-700 dark:text-obs-text-secondary"
                />
              </div>
            </div>
          );
        })()
      )}

      {/* Dedicated Sticky Mobile Review Bottom Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-900/8 bg-white/95 px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] backdrop-blur-md dark:border-white/8 dark:bg-obs-sidebar/95">
        <div className="mx-auto flex max-w-lg items-center gap-2">
          <button
            type="button"
            disabled={currentIdx <= 0}
            onClick={onPrev}
            aria-label="Soal review sebelumnya"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-900/10 bg-white text-slate-700 active:scale-95 disabled:opacity-40 dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onOpenDrawer}
            className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-900/10 bg-light-elevated px-3 text-xs font-bold text-slate-800 active:scale-[0.98] dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text"
          >
            <LayoutGrid className="h-4 w-4 text-brand dark:text-brand-tint" />
            <span className="tabular-nums-mono">
              {filteredAnswers.length > 0 ? `${currentIdx + 1} / ${filteredAnswers.length}` : '0 / 0'}
            </span>
          </button>

          <button
            type="button"
            disabled={currentIdx >= filteredAnswers.length - 1}
            onClick={onNext}
            aria-label="Soal review berikutnya"
            className="flex h-11 shrink-0 items-center justify-center gap-1 rounded-xl bg-brand px-4 text-xs font-bold text-white active:scale-95 disabled:opacity-40"
          >
            <span>Lanjut</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Bottom Sheet: Filter & Number Grid */}
      {drawerMounted && (
        <div className="fixed inset-0 z-40 flex items-end">
          <div
            className={`sheet-backdrop-transition fixed inset-0 bg-slate-950/50 backdrop-blur-xs dark:bg-black/65 ${
              drawerVisible ? 'opacity-100' : 'opacity-0'
            }`}
            onClick={onCloseDrawer}
          />
          <div
            className={`sheet-panel-transition obs-overlay-shadow relative z-10 max-h-[84vh] w-full overflow-y-auto rounded-t-[24px] border-t border-slate-200 bg-white px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl dark:border-obs-border dark:bg-obs-card ${
              drawerVisible ? 'translate-y-0' : 'translate-y-full'
            }`}
          >
            <div className="mb-2.5 flex justify-center">
              <div className="h-1 w-10 rounded-full bg-slate-300 dark:bg-white/20" />
            </div>
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 dark:text-obs-text">
                Filter &amp; Navigasi Review
              </span>
              <button
                type="button"
                onClick={onCloseDrawer}
                aria-label="Tutup navigasi review"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-obs-text-secondary dark:hover:bg-obs-elevated"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderGridPanel(true)}
          </div>
        </div>
      )}
    </div>
  );
}
