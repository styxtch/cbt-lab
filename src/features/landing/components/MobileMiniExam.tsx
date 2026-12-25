import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, Save, Shuffle, XCircle } from 'lucide-react';
import { RichMathText } from '../../../components/ui/RichMathText';
import {
  pickRandomMiniExamQuestion,
  useMiniExamReveal,
  type MiniOptionKey,
  type PreparedMiniExamQuestion,
} from './heroMiniExamPool';

function formatHms(totalSeconds: number): string {
  const h = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const s = String(totalSeconds % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function MobileMiniExam() {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [isInView, setIsInView] = useState(true);
  const [question, setQuestion] = useState<PreparedMiniExamQuestion>(() =>
    pickRandomMiniExamQuestion()
  );
  const [runKey, setRunKey] = useState(0);
  const [selected, setSelected] = useState<MiniOptionKey | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [remainingSec, setRemainingSec] = useState(1 * 3600 + 38 * 60 + 42);

  const { typedText, isTypingDone, visibleOptions } = useMiniExamReveal(question.stem, runKey);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsInView(entries[0]?.isIntersecting ?? true);
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isInView) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [isInView]);

  const isCorrect = submitted && selected === question.correctKey;

  const handleSelectOption = (key: MiniOptionKey) => {
    if (submitted) return;
    setSelected(key);
  };

  const handleSubmit = () => {
    if (!selected) return;
    setSubmitted(true);
  };

  const handleNextQuestion = () => {
    const next = pickRandomMiniExamQuestion(question.id);
    setQuestion(next);
    setRunKey((prev) => prev + 1);
    setSelected(null);
    setSubmitted(false);
  };

  // Use 1-column layout on mobile if any option text is longer (e.g., syllogism / duration)
  const hasLongOption = question.options.some((opt) => opt.label.length > 10);

  return (
    <div
      ref={cardRef}
      className="rounded-2xl border border-slate-900/8 bg-white p-4 shadow-[0_18px_42px_-14px_rgba(15,23,42,0.14),0_6px_16px_-6px_rgba(59,91,219,0.10)] dark:border-white/8 dark:bg-obs-card dark:shadow-[0_18px_46px_-12px_rgba(0,0,0,0.65),0_4px_16px_-6px_rgba(59,91,219,0.18)]"
    >
      {/* Compact 1-Row Meta Bar */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-brand/12 px-2.5 py-1 text-[11px] font-bold text-brand dark:bg-brand/18 dark:text-brand-tint">
            {question.categoryLabel}
          </span>
          <span className="tabular-nums-mono text-[11px] font-medium text-slate-500 dark:text-obs-text-muted">
            Soal {question.questionNumber}/{question.totalQuestions}
          </span>
        </div>
        <span className="tabular-nums-mono inline-flex items-center gap-1 rounded-lg bg-light-elevated px-2 py-1 text-[11px] font-bold text-slate-700 dark:bg-obs-elevated dark:text-obs-text">
          <Clock className="h-3 w-3 text-amber-500 dark:text-obs-amber" />
          {formatHms(remainingSec)}
        </span>
      </div>

      {/* Question Stem with Zero-Shift Typewriter + KaTeX */}
      <div className="mt-3 grid rounded-xl bg-light-elevated/80 px-3.5 py-3 text-[13.5px] leading-relaxed text-slate-800 dark:bg-obs-elevated/80 dark:text-obs-text">
        <div
          className="pointer-events-none col-start-1 row-start-1 select-none invisible"
          aria-hidden="true"
        >
          <RichMathText text={question.stem} />
        </div>
        <div className="col-start-1 row-start-1">
          <RichMathText text={typedText} />
          {!isTypingDone && (
            <span
              aria-hidden="true"
              className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse rounded-full bg-brand dark:bg-brand-tint"
            />
          )}
        </div>
      </div>

      {/* Staggered A -> B -> C -> D Options */}
      <div
        className={`mt-3 grid gap-2 ${hasLongOption ? 'grid-cols-1' : 'grid-cols-2'}`}
        role="radiogroup"
        aria-label="Pilihan jawaban demo"
      >
        {question.options.map((opt, idx) => {
          const isRevealed = idx < visibleOptions;
          const isSelected = selected === opt.key;
          const isAnswerKey = opt.isCorrect;

          let optionClass =
            'border-slate-900/8 bg-white text-slate-800 active:scale-[0.98] dark:border-white/8 dark:bg-obs-card dark:text-obs-text';
          let badgeClass =
            'bg-light-elevated text-slate-600 dark:bg-obs-elevated dark:text-obs-text-secondary';

          if (submitted) {
            if (isAnswerKey) {
              optionClass =
                'border-emerald-500/60 bg-emerald-500/10 text-emerald-950 dark:border-obs-accent/60 dark:bg-obs-accent/14 dark:text-obs-text';
              badgeClass = 'bg-emerald-600 text-white dark:bg-obs-accent';
            } else if (isSelected && !isAnswerKey) {
              optionClass =
                'border-rose-500/60 bg-rose-500/10 text-rose-950 dark:border-obs-danger/60 dark:bg-obs-danger/14 dark:text-obs-text';
              badgeClass = 'bg-rose-600 text-white dark:bg-obs-danger';
            } else {
              optionClass =
                'border-slate-900/6 bg-white/55 text-slate-400 dark:border-white/6 dark:bg-obs-card/55 dark:text-obs-text-muted';
            }
          } else if (isSelected) {
            optionClass =
              'border-brand bg-brand/10 text-slate-900 ring-1 ring-brand/25 dark:border-brand dark:bg-brand/16 dark:text-obs-text';
            badgeClass = 'bg-brand text-white';
          }

          return (
            <button
              key={`${question.id}-${opt.key}`}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={submitted || !isRevealed}
              onClick={() => handleSelectOption(opt.key)}
              className={`flex min-h-[44px] items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-[13px] font-semibold transition-all duration-300 ease-out disabled:cursor-default ${
                isRevealed
                  ? 'translate-y-0 opacity-100'
                  : 'pointer-events-none translate-y-2 opacity-0'
              } ${optionClass}`}
            >
              <span
                className={`tabular-nums-mono flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold transition-colors ${badgeClass}`}
              >
                {opt.key}
              </span>
              <span className="min-w-0 leading-snug">{opt.label}</span>
              {submitted && isAnswerKey && (
                <CheckCircle2 className="ml-auto h-4 w-4 shrink-0 text-emerald-600 dark:text-obs-accent-tint" />
              )}
              {submitted && isSelected && !isAnswerKey && (
                <XCircle className="ml-auto h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Compact Explanation Box */}
      {submitted && (
        <div
          className={`animate-modal-enter mt-3 rounded-xl border p-3 text-xs leading-relaxed ${
            isCorrect
              ? 'border-emerald-500/30 bg-emerald-500/10 text-slate-800 dark:border-obs-accent/35 dark:bg-obs-accent/12 dark:text-obs-text'
              : 'border-rose-500/30 bg-rose-500/8 text-slate-800 dark:border-obs-danger/35 dark:bg-obs-danger/12 dark:text-obs-text'
          }`}
        >
          <div
            className={`mb-1 flex items-center gap-1.5 font-extrabold ${
              isCorrect
                ? 'text-emerald-700 dark:text-obs-accent-tint'
                : 'text-rose-700 dark:text-rose-400'
            }`}
          >
            {isCorrect ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                Benar (+5 poin)
              </>
            ) : (
              <>
                <XCircle className="h-3.5 w-3.5 shrink-0" />
                Belum tepat • Kunci: {question.correctKey} ({question.correctLabel})
              </>
            )}
          </div>
          <RichMathText
            as="p"
            className="text-slate-700 dark:text-obs-text-secondary"
            text={question.explanationMobile}
          />
        </div>
      )}

      {/* Single Clear Action Button */}
      <div className="mt-3">
        {!submitted ? (
          <button
            type="button"
            disabled={!selected}
            onClick={handleSubmit}
            className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-bold text-white shadow-xs transition-all hover:bg-brand-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{selected ? `Simpan & Cek Opsi ${selected}` : 'Pilih Jawaban Dulu'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleNextQuestion}
            className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-brand/25 bg-brand/10 px-4 text-xs font-bold text-brand transition-colors active:scale-[0.99] dark:border-brand-tint/30 dark:bg-brand/18 dark:text-brand-tint"
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span>Soal Lain</span>
          </button>
        )}
      </div>
    </div>
  );
}
