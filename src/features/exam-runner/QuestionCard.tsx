import { ChevronLeft, ChevronRight, Eraser, Flag, Timer } from 'lucide-react';
import type { ActiveRunnerQuestion } from '../../db/types';
import { useFlipReflow } from '../../hooks/useFlipReflow';
import type { QuestionFontSize } from '../../stores/usePreferencesStore';
import { formatQuestionTimer } from '../../utils/formatTime';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { QuestionImage } from '../../components/ui/QuestionImage';
import { RichMathText } from '../../components/ui/RichMathText';

interface QuestionCardProps {
  question: ActiveRunnerQuestion;
  totalQuestions: number;
  fontSize: QuestionFontSize;
  showQuestionTimer: boolean;
  isFirst: boolean;
  isLast: boolean;
  onSelectOption: (originalLabel: string) => void;
  onClearAnswer: () => void;
  onToggleFlag: () => void;
  onPrev: () => void;
  onNext: () => void;
  onFinish: () => void;
}

const STEM_SIZE_CLASS: Record<QuestionFontSize, string> = {
  normal: 'text-base leading-[1.72]',
  large: 'text-lg leading-[1.72]',
  xlarge: 'text-xl leading-[1.72]',
};

const OPT_SIZE_CLASS: Record<QuestionFontSize, string> = {
  normal: 'text-[14.5px]',
  large: 'text-base',
  xlarge: 'text-lg',
};

export function QuestionCard({
  question,
  totalQuestions,
  fontSize,
  showQuestionTimer,
  isFirst,
  isLast,
  onSelectOption,
  onClearAnswer,
  onToggleFlag,
  onPrev,
  onNext,
  onFinish,
}: QuestionCardProps) {
  const { containerRef, registerItem } = useFlipReflow(question.answerId);

  return (
    <div ref={containerRef} className="rounded-[22px]">
      <Card className="h-full rounded-[22px]">
        <CardContent className="p-5 sm:p-7 lg:p-8">
          {/* Header Metadata */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/6 pb-4 dark:border-white/6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="tabular-nums-mono text-sm font-extrabold text-slate-900 dark:text-obs-text">
                Soal No. {question.displayOrder}
              </span>
              <span className="text-xs text-slate-400 dark:text-obs-text-muted">dari {totalQuestions}</span>
              <Badge variant="primary">{question.categoryName}</Badge>
              {question.topic && (
                <Badge variant="neutral" className="hidden sm:inline-flex">
                  {question.topic}
                </Badge>
              )}
              {question.scoringType === 'WEIGHTED_OPTION' && (
                <Badge variant="neutral">Skala Poin 1–5</Badge>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {showQuestionTimer && (
                <span
                  title="Durasi pengerjaan pada soal ini"
                  aria-label={`Durasi soal ini ${formatQuestionTimer(question.timeSpentSeconds)}`}
                  className="tabular-nums-mono inline-flex items-center gap-1.5 rounded-full border border-slate-900/8 bg-light-elevated px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:border-white/8 dark:bg-obs-elevated dark:text-obs-text-secondary"
                >
                  <Timer className="h-3.5 w-3.5 text-slate-400 dark:text-obs-text-muted" />
                  <span>{formatQuestionTimer(question.timeSpentSeconds)}</span>
                </span>
              )}
              {question.isFlagged && (
                <Badge variant="warning">
                  <Flag className="h-3 w-3" /> Ditandai Ragu-ragu
                </Badge>
              )}
            </div>
          </div>

          {/* Question Stem & Optional Image */}
          <RichMathText
            as="div"
            text={question.stem}
            className={`mt-5 whitespace-pre-line font-medium text-slate-900 dark:text-obs-text ${STEM_SIZE_CLASS[fontSize]}`}
          />

          {question.imageUrl && (
            <QuestionImage src={question.imageUrl} alt={`Gambar soal nomor ${question.displayOrder}`} />
          )}

          {/* Option Tiles (transition-all + smooth FLIP vertical reflow) */}
          {(() => {
            const hasOptionImages = question.options.some((o) => Boolean(o.imageUrl));
            return (
              <div
                className={hasOptionImages ? 'mt-6 grid gap-2.5 sm:grid-cols-2' : 'mt-6 space-y-2.5'}
                role="radiogroup"
                aria-label="Pilihan jawaban"
              >
                {question.options.map((opt, idx) => {
                  const selected = question.selectedOptionLabel === opt.originalLabel;
                  return (
                    <button
                      key={opt.displayLabel}
                      ref={registerItem(`opt-${idx}`)}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => onSelectOption(opt.originalLabel)}
                      className={`group flex min-h-[54px] w-full items-start gap-3.5 rounded-[14px] border-[1.5px] p-3.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                        selected
                          ? 'border-brand bg-[#3B5BDB]/10 ring-2 ring-[#3B5BDB]/12 dark:border-brand dark:bg-[#3B5BDB]/16 dark:ring-[#3B5BDB]/20'
                          : 'border-slate-900/8 bg-white hover:border-slate-900/15 hover:bg-light-elevated dark:border-white/8 dark:bg-obs-card dark:hover:border-white/15 dark:hover:bg-obs-elevated'
                      }`}
                    >
                      <span
                        className={`tabular-nums-mono mt-0.5 flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[9px] border text-xs font-bold transition-colors ${
                          selected
                            ? 'border-brand bg-brand text-white'
                            : 'border-slate-900/8 bg-light-elevated text-slate-700 group-hover:border-slate-900/15 dark:border-white/8 dark:bg-obs-elevated dark:text-obs-text-secondary dark:group-hover:border-white/15 dark:group-hover:text-obs-text'
                        }`}
                      >
                        {opt.displayLabel}
                      </span>
                      <div className="min-w-0 flex-1 space-y-2 pt-0.5">
                        {opt.imageUrl && (
                          <img
                            src={opt.imageUrl}
                            alt={`Pilihan ${opt.displayLabel}`}
                            className="block max-h-32 max-w-full rounded-lg border border-slate-200 bg-white object-contain p-1 dark:border-white/10"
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
            );
          })()}

          {/* Desktop Action Bar: Sebelumnya (kiri) | Tandai Ragu-ragu + Kosongkan (tengah) | Selanjutnya (kanan) */}
          <div
            ref={registerItem('action-bar')}
            className="mt-7 hidden flex-wrap items-center justify-between gap-3 border-t border-slate-900/6 pt-5 dark:border-white/6 lg:flex"
          >
            <Button
              variant="secondary"
              disabled={isFirst}
              icon={<ChevronLeft className="h-4 w-4" />}
              onClick={onPrev}
            >
              Sebelumnya
            </Button>

            <div className="flex items-center gap-2">
              <Button
                variant={question.isFlagged ? 'warning' : 'secondary'}
                icon={<Flag className="h-4 w-4" />}
                onClick={onToggleFlag}
              >
                {question.isFlagged ? 'Hapus Tanda Ragu' : 'Tandai Ragu-ragu'}
              </Button>

              {question.selectedOptionLabel && (
                <Button
                  variant="ghost"
                  icon={<Eraser className="h-4 w-4" />}
                  onClick={onClearAnswer}
                >
                  Kosongkan
                </Button>
              )}
            </div>

            {isLast ? (
              <Button onClick={onFinish}>Selesai Ujian</Button>
            ) : (
              <Button onClick={onNext}>
                Selanjutnya
                <ChevronRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
