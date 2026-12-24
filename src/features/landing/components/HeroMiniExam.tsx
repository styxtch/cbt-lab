import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, Flag, RotateCcw, Save, XCircle } from 'lucide-react';
import { RichMathText } from '../../../components/ui/RichMathText';

const HERO_OPTIONS = [
  { key: 'A', label: '21' },
  { key: 'B', label: '27' },
  { key: 'C', label: '33' },
  { key: 'D', label: '39' },
] as const;

type OptionKey = (typeof HERO_OPTIONS)[number]['key'];

const CORRECT_OPTION: OptionKey = 'B';

function formatHms(totalSeconds: number): string {
  const h = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const s = String(totalSeconds % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function HeroMiniExam() {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [isInView, setIsInView] = useState(true);
  const [selected, setSelected] = useState<OptionKey | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [flagged, setFlagged] = useState(false);
  const [remainingSec, setRemainingSec] = useState(1 * 3600 + 38 * 60 + 42);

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

  const isCorrect = submitted && selected === CORRECT_OPTION;

  const handleSelectOption = (key: OptionKey) => {
    if (submitted) return;
    setSelected(key);
  };

  const handleSaveAnswer = () => {
    if (!selected) return;
    setSubmitted(true);
    setFlagged(false);
  };

  const handleReset = () => {
    setSelected(null);
    setSubmitted(false);
    setFlagged(false);
  };

  const gridQ32Class = flagged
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
              TIU • Numerik
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-obs-text-muted">
              Soal No. 32 / 110
            </span>
          </div>
          <span className="tabular-nums-mono inline-flex items-center gap-1.5 rounded-lg border border-slate-900/10 bg-light-elevated px-2.5 py-1 text-xs font-bold text-slate-800 dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text">
            <Clock className="h-3.5 w-3.5 text-amber-500 dark:text-obs-amber" />
            {formatHms(remainingSec)}
          </span>
        </div>

        {/* Question Card with real KaTeX via RichMathText */}
        <div className="rounded-xl border border-slate-900/8 bg-light-elevated/75 p-3.5 text-sm leading-relaxed text-slate-800 dark:border-white/8 dark:bg-obs-elevated/75 dark:text-obs-text">
          <RichMathText text="Jika $3x + 2y = 24$ dan $x - y = 3$, berapakah nilai dari $x^2 - y^2$?" />
        </div>

        {/* Fixed-Height Interactive Body (Options + Explanation) so revealing explanation causes zero layout shift */}
        <div
          className={`mt-3 flex flex-col md:h-[228px] ${
            submitted ? 'justify-between' : 'justify-center'
          }`}
        >
          {/* Interactive Options: 1-col before submit, compact 2x2 grid after submit to make room for explanation */}
          <div className={submitted ? 'grid grid-cols-2 gap-2' : 'space-y-2'}>
            {HERO_OPTIONS.map((opt) => {
              const isSelected = selected === opt.key;
              const isAnswerKey = opt.key === CORRECT_OPTION;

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
                  key={opt.key}
                  type="button"
                  disabled={submitted}
                  onClick={() => handleSelectOption(opt.key)}
                  className={`flex w-full items-center gap-2.5 rounded-xl border px-3 text-left text-xs font-medium transition-all disabled:cursor-default sm:text-sm ${
                    submitted ? 'py-2' : 'py-2.5'
                  } ${optionClasses}`}
                >
                  <span
                    className={`tabular-nums-mono flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold transition-colors ${badgeClasses}`}
                  >
                    {opt.key}
                  </span>
                  <span className={isSelected || (submitted && isAnswerKey) ? 'font-semibold' : ''}>
                    {opt.label}
                  </span>
                  {submitted && isAnswerKey && (
                    <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-obs-accent-tint">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Kunci
                    </span>
                  )}
                  {submitted && isSelected && !isAnswerKey && (
                    <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 dark:text-rose-400">
                      <XCircle className="h-3.5 w-3.5" />
                      Pilihanmu
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Result & Explanation Box (Revealed ONLY after clicking Simpan, fits within fixed height) */}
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
                      Kurang Tepat • Kunci: B (27)
                    </>
                  )}
                </span>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-obs-text-muted">
                  Pembahasan
                </span>
              </div>
              <div className="space-y-0.5 text-slate-700 dark:text-obs-text-secondary">
                <RichMathText
                  as="p"
                  text="Dari $x - y = 3$, diperoleh $x = y + 3$. Substitusikan ke $3(y + 3) + 2y = 24 \Rightarrow 5y = 15 \Rightarrow y = 3$ dan $x = 6$."
                />
                <RichMathText
                  as="p"
                  text="Maka $x^2 - y^2 = 6^2 - 3^2 = 36 - 9 = 27$ (Opsi B)."
                />
              </div>
            </div>
          )}
        </div>

        {/* Mini Question Grid & Save / Reset Action Footer */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-900/8 pt-3.5 dark:border-white/8">
          <div className="flex items-center gap-1.5" aria-label="Mini navigasi nomor soal">
            <span className="tabular-nums-mono flex h-6 w-6 items-center justify-center rounded-md bg-emerald-600 text-xs font-bold text-white dark:bg-obs-accent">
              30
            </span>
            <span className="tabular-nums-mono flex h-6 w-6 items-center justify-center rounded-md bg-emerald-600 text-xs font-bold text-white dark:bg-obs-accent">
              31
            </span>
            <span
              className={`tabular-nums-mono flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold transition-colors ${gridQ32Class}`}
            >
              32
            </span>
            <span className="tabular-nums-mono flex h-6 w-6 items-center justify-center rounded-md bg-amber-400 text-xs font-bold text-slate-950">
              33
            </span>
            <span className="tabular-nums-mono flex h-6 w-6 items-center justify-center rounded-md bg-light-elevated text-xs font-bold text-slate-500 dark:bg-obs-elevated dark:text-obs-text-muted">
              34
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!submitted ? (
              <>
                <button
                  type="button"
                  onClick={() => setFlagged((prev) => !prev)}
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
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-900/10 bg-light-elevated px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-light-hover hover:text-slate-900 dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover dark:hover:text-obs-text"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Coba Lagi
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
