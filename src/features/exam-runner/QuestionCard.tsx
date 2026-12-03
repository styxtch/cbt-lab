import { ChevronLeft, ChevronRight, Eraser, Flag, Timer } from 'lucide-react';
import type { ActiveRunnerQuestion } from '../../db/types';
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
  normal: 'text-base leading-relaxed',
  large: 'text-lg leading-relaxed',
  xlarge: 'text-xl leading-relaxed',
};

const OPT_SIZE_CLASS: Record<QuestionFontSize, string> = {
  normal: 'text-sm sm:text-[15px]',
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
  return (
    <Card>
      <CardContent className="p-5 sm:p-7">
        {/* Header Metadata */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-obs-border-subtle">
          <div className="flex flex-wrap items-center gap-2">
            <span className="tabular-nums-mono text-sm font-bold text-slate-900 dark:text-obs-text">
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
                className="tabular-nums-mono inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100/90 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-secondary"
              >
                <Timer className="h-3.5 w-3.5 text-slate-500 dark:text-obs-accent-tint" />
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

        {/* Option Tiles */}
        {(() => {
          const hasOptionImages = question.options.some((o) => Boolean(o.imageUrl));
          return (
            <div
              className={hasOptionImages ? 'mt-6 grid gap-2.5 sm:grid-cols-2' : 'mt-6 space-y-2.5'}
              role="radiogroup"
              aria-label="Pilihan jawaban"
            >
              {question.options.map((opt) => {
                const selected = question.selectedOptionLabel === opt.originalLabel;
                return (
                  <button
                    key={opt.originalLabel}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onSelectOption(opt.originalLabel)}
                    className={`group flex min-h-[52px] w-full items-start gap-3.5 rounded-xl border p-3.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-obs-accent ${
                      selected
                        ? 'border-blue-600 bg-blue-50/75 ring-1 ring-blue-600 dark:border-obs-accent dark:bg-[#10B981]/12 dark:ring-obs-accent/40'
                        : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50/70 dark:border-obs-border dark:bg-obs-elevated/70 dark:hover:border-obs-hover dark:hover:bg-obs-hover'
                    }`}
                  >
                    <span
                      className={`tabular-nums-mono mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition-colors ${
                        selected
                          ? 'border-blue-600 bg-blue-600 text-white dark:border-obs-accent dark:bg-obs-accent dark:text-obs-canvas'
                          : 'border-slate-300 bg-slate-50 text-slate-700 group-hover:border-blue-400 dark:border-obs-border dark:bg-obs-card dark:text-obs-text-secondary dark:group-hover:border-obs-text-muted dark:group-hover:text-obs-text'
                      }`}
                    >
                      {opt.displayLabel}
                    </span>
                    <div className="min-w-0 flex-1 space-y-2">
                      {opt.imageUrl && (
                        <img
                          src={opt.imageUrl}
                          alt={`Pilihan ${opt.displayLabel}`}
                          className="block max-h-32 max-w-full rounded-lg border border-slate-200 bg-white object-contain p-1 dark:border-obs-border"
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

        {/* Desktop Action Bar */}
        <div className="mt-7 hidden flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-obs-border-subtle lg:flex">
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
  );
}
