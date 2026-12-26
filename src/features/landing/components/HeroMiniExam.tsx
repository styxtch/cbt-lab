import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, Flag, Save, Shuffle, XCircle } from 'lucide-react';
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

export interface HeroMiniExamProps {
  onQuestionChange?: (questionNumber: number) => void;
  onStatusChange?: (questionNumber: number, status: 0 | 1 | 2 | 3) => void;
}

export function HeroMiniExam({
  onQuestionChange,
  onStatusChange,
}: HeroMiniExamProps = {}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [isInView, setIsInView] = useState(true);
  const [question, setQuestion] = useState<PreparedMiniExamQuestion>(() =>
    pickRandomMiniExamQuestion()
  );
  const [runKey, setRunKey] = useState(0);
  const [selected, setSelected] = useState<MiniOptionKey | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [flagged, setFlagged] = useState(false);
  const [remainingSec, setRemainingSec] = useState(1 * 3600 + 38 * 60 + 42);

  const { typedText, isTypingDone, visibleOptions } = useMiniExamReveal(question.stem, runKey);

  useEffect(() => {
    onQuestionChange?.(question.questionNumber);
  }, [question.questionNumber, onQuestionChange]);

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

  const handleSaveAnswer = () => {
    if (!selected) return;
    setSubmitted(true);
    setFlagged(false);
    onStatusChange?.(question.questionNumber, selected === question.correctKey ? 1 : 3);
  };

  const handleToggleFlag = () => {
    const nextFlagged = !flagged;
    setFlagged(nextFlagged);
    onStatusChange?.(question.questionNumber, nextFlagged ? 2 : 0);
  };

  const handleNextQuestion = () => {
    const next = pickRandomMiniExamQuestion(question.id);
    setQuestion(next);
    setRunKey((prev) => prev + 1);
    setSelected(null);
    setSubmitted(false);
    setFlagged(false);
  };

  const activeNum = question.questionNumber;
  const gridCurrentClass = flagged
    ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-400/50'
    : submitted
      ? isCorrect
        ? 'bg-emerald-600 text-white ring-2 ring-emerald-500/40 dark:bg-obs-accent'
        : 'bg-rose-600 text-white ring-2 ring-rose-500/40 dark:bg-obs-danger'
      : 'bg-brand text-white ring-2 ring-brand/45';

  return (
    <div
      ref={cardRef}
      className="overflow-hidden rounded-2xl border border-slate-900/10 bg-white shadow-[0_24px_60px_-15px_rgba(15,23,42,0.16),0_8px_24px_-8px_rgba(59,91,219,0.14)] dark:border-white/10 dark:bg-obs-card dark:shadow-[0_24px_64px_-12px_rgba(0,0,0,0.72),0_6px_20px_-6px_rgba(59,91,219,0.22)]"
    >
      {/* Browser Top Chrome */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-900/8 bg-light-elevated px-4 py-2.5 dark:border-white/8 dark:bg-obs-elevated/90">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-500/80" />
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400/80" />
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500/80" />
          <span className="tabular-nums-mono ml-2 truncate rounded-md border border-slate-900/8 bg-white px-2 py-0.5 text-[11px] text-slate-500 dark:border-white/8 dark:bg-obs-card dark:text-obs-text-muted">
            cbt-lab / exam / live-demo
          </span>
        </div>
        <span className="shrink-0 rounded-full bg-emerald-500/14 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-obs-accent-tint">
          {submitted ? 'Hasil & Pembahasan' : 'Pilih lalu Simpan'}
        </span>
      </div>

      {/* Interactive Mini Exam Body */}
      <div className="p-4 sm:p-5">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-brand/12 px-2.5 py-1 text-xs font-bold text-brand dark:bg-brand/18 dark:text-brand-tint">
              {question.categoryLabel}
            </span>
            <span className="tabular-nums-mono text-xs font-medium text-slate-500 dark:text-obs-text-muted">
              Soal No. {question.questionNumber} / {question.totalQuestions}
            </span>
          </div>
          <span className="tabular-nums-mono inline-flex items-center gap-1.5 rounded-lg border border-slate-900/10 bg-light-elevated px-2.5 py-1 text-xs font-bold text-slate-800 dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text">
            <Clock className="h-3.5 w-3.5 text-amber-500 dark:text-obs-amber" />
            {formatHms(remainingSec)}
          </span>
        </div>

        {/* Question Card with Zero-Shift Typewriter + KaTeX */}
        <div className="grid rounded-xl border border-slate-900/8 bg-light-elevated/75 p-3.5 text-sm leading-relaxed text-slate-800 dark:border-white/8 dark:bg-obs-elevated/75 dark:text-obs-text">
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

        {/* Fixed-Height Interactive Body (Options + Explanation) so revealing causes zero layout shift */}
        <div
          className={`mt-3 flex flex-col md:h-[228px] ${
            submitted ? 'justify-between' : 'justify-center'
          }`}
        >
          {/* Interactive Options: staggered A -> B -> C -> D reveal */}
          <div className={submitted ? 'grid grid-cols-2 gap-2' : 'space-y-2'}>
            {question.options.map((opt, idx) => {
              const isRevealed = idx < visibleOptions;
              const isSelected = selected === opt.key;
              const isAnswerKey = opt.isCorrect;

              let optionClasses =
                'border-slate-900/8 bg-white text-slate-700 hover:border-brand/40 hover:bg-light-elevated/60 dark:border-white/8 dark:bg-obs-card dark:text-obs-text-secondary dark:hover:border-brand/50 dark:hover:bg-obs-elevated/60';
              let badgeClasses =
                'bg-light-elevated text-slate-600 dark:bg-obs-elevated dark:text-obs-text-secondary';

              if (submitted) {
                if (isAnswerKey) {
                  optionClasses =
                    'border-emerald-500/60 bg-emerald-500/10 text-emerald-950 dark:border-obs-accent/60 dark:bg-obs-accent/14 dark:text-obs-text';
                  badgeClasses = 'bg-emerald-600 text-white dark:bg-obs-accent';
                } else if (isSelected && !isAnswerKey) {
                  optionClasses =
                    'border-rose-500/60 bg-rose-500/10 text-rose-950 dark:border-obs-danger/60 dark:bg-obs-danger/14 dark:text-obs-text';
                  badgeClasses = 'bg-rose-600 text-white dark:bg-obs-danger';
                } else {
                  optionClasses =
                    'border-slate-900/6 bg-white/60 text-slate-400 dark:border-white/6 dark:bg-obs-card/60 dark:text-obs-text-muted';
                }
              } else if (isSelected) {
                optionClasses =
                  'border-brand bg-brand/10 text-slate-900 dark:border-brand dark:bg-brand/16 dark:text-obs-text';
                badgeClasses = 'bg-brand text-white';
              }

              return (
                <button
                  key={`${question.id}-${opt.key}`}
                  type="button"
                  disabled={submitted || !isRevealed}
                  onClick={() => handleSelectOption(opt.key)}
                  className={`flex w-full items-center gap-2.5 rounded-xl border px-3 text-left text-xs font-medium transition-all duration-300 ease-out disabled:cursor-default sm:text-sm ${
                    submitted ? 'py-2' : 'py-2.5'
                  } ${
                    isRevealed
                      ? 'translate-y-0 opacity-100'
                      : 'pointer-events-none translate-y-2 opacity-0'
                  } ${optionClasses}`}
                >
                  <span
                    className={`tabular-nums-mono flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold transition-colors ${badgeClasses}`}
                  >
                    {opt.key}
                  </span>
                  <span
                    className={`min-w-0 truncate ${
                      isSelected || (submitted && isAnswerKey) ? 'font-semibold' : ''
                    }`}
                  >
                    {opt.label}
                  </span>
                  {submitted && isAnswerKey && (
                    <span className="ml-auto inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-obs-accent-tint">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Kunci
                    </span>
                  )}
                  {submitted && isSelected && !isAnswerKey && (
                    <span className="ml-auto inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-rose-600 dark:text-rose-400">
                      <XCircle className="h-3.5 w-3.5" />
                      Pilihanmu
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Result & Explanation Box */}
          {submitted && (
            <div
              className={`animate-modal-enter mt-2.5 flex-1 overflow-y-auto rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
                isCorrect
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-slate-800 dark:border-obs-accent/35 dark:bg-obs-accent/12 dark:text-obs-text'
                  : 'border-rose-500/30 bg-rose-500/8 text-slate-800 dark:border-obs-danger/35 dark:bg-obs-danger/12 dark:text-obs-text'
              }`}
            >
              <div className="mb-1 flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 font-extrabold ${
                    isCorrect
                      ? 'text-emerald-700 dark:text-obs-accent-tint'
                      : 'text-rose-700 dark:text-rose-400'
                  }`}
                >
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Jawaban Benar (+5 poin)
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5" />
                      Kurang Tepat • Kunci: {question.correctKey} ({question.correctLabel})
                    </>
                  )}
                </span>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-obs-text-muted">
                  Pembahasan
                </span>
              </div>
              <div className="space-y-0.5 text-slate-700 dark:text-obs-text-secondary">
                <RichMathText as="p" text={question.explanationDesktop[0]} />
                <RichMathText
                  as="p"
                  text={`${question.explanationDesktop[1]} (Opsi ${question.correctKey})`}
                />
              </div>
            </div>
          )}
        </div>

        {/* Mini Question Grid & Save / Next Question Action Footer */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-900/8 pt-3.5 dark:border-white/8">
          <div className="flex items-center gap-1.5" aria-label="Mini navigasi nomor soal">
            <span className="tabular-nums-mono flex h-6 w-6 items-center justify-center rounded-md bg-emerald-600 text-xs font-bold text-white dark:bg-obs-accent">
              {Math.max(1, activeNum - 2)}
            </span>
            <span className="tabular-nums-mono flex h-6 w-6 items-center justify-center rounded-md bg-emerald-600 text-xs font-bold text-white dark:bg-obs-accent">
              {Math.max(2, activeNum - 1)}
            </span>
            <span
              className={`tabular-nums-mono flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold transition-colors ${gridCurrentClass}`}
            >
              {activeNum}
            </span>
            <span className="tabular-nums-mono flex h-6 w-6 items-center justify-center rounded-md bg-amber-400 text-xs font-bold text-slate-950">
              {activeNum + 1}
            </span>
            <span className="tabular-nums-mono flex h-6 w-6 items-center justify-center rounded-md bg-light-elevated text-xs font-bold text-slate-500 dark:bg-obs-elevated dark:text-obs-text-muted">
              {activeNum + 2}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!submitted ? (
              <>
                <button
                  type="button"
                  onClick={handleToggleFlag}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    flagged
                      ? 'border-amber-500/45 bg-amber-500/16 text-amber-800 dark:text-amber-300'
                      : 'border-slate-900/10 bg-light-elevated text-slate-600 hover:text-slate-900 dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:text-obs-text'
                  }`}
                >
                  <Flag className="h-3.5 w-3.5" />
                  Ragu-ragu
                </button>
                <button
                  type="button"
                  disabled={!selected}
                  onClick={handleSaveAnswer}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Save className="h-3.5 w-3.5" />
                  Simpan Jawaban
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleNextQuestion}
                className="inline-flex items-center gap-1.5 rounded-lg border border-brand/25 bg-brand/10 px-3 py-1.5 text-xs font-bold text-brand transition-colors hover:bg-brand/18 dark:border-brand-tint/30 dark:bg-brand/18 dark:text-brand-tint dark:hover:bg-brand/26"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Soal Lain
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
