import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Clock, LayoutDashboard, Play } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { formatCountdown } from '../../../utils/formatTime';
import { HeroMiniExam } from '../components/HeroMiniExam';
import { Reveal } from '../components/Reveal';
import type { LandingState } from '../useLandingState';
import type { CardWorldRect } from './QuestionField';
import { useHeroExamStatus } from './useHeroExamStatus';

const HeroScene = lazy(() => import('./HeroScene'));

const DESKTOP_LG_QUERY = '(min-width: 1024px)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const WORLD_H = 2 * 20 * Math.tan((17.5 * Math.PI) / 180);

function matchMediaSafe(query: string): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(query).matches;
}

class HeroSceneErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    if (import.meta.env.DEV) {
      console.warn('HeroScene failed to initialize, falling back to non-WebGL hero:', error);
    }
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

interface HeroSectionProps {
  state: LandingState;
}

export function HeroSection({ state }: HeroSectionProps) {
  const {
    theme,
    isReturningUser,
    activeSession,
    goToDashboard,
    openDemoModal,
    handleResumeActive,
  } = state;
  const sectionRef = useRef<HTMLElement | null>(null);
  const cardWrapRef = useRef<HTMLDivElement | null>(null);
  const revealWrapRef = useRef<HTMLDivElement | null>(null);

  const [isDesktopLg, setIsDesktopLg] = useState<boolean>(() => matchMediaSafe(DESKTOP_LG_QUERY));
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    matchMediaSafe(REDUCED_MOTION_QUERY)
  );
  const [isHeroVisible, setIsHeroVisible] = useState<boolean>(true);
  const [cardRect, setCardRect] = useState<CardWorldRect | null>(null);

  const {
    statuses,
    activeQuestion,
    activeTileStatus,
    pulseVersion,
    counts,
    handleQuestionChange,
    handleStatusChange,
  } = useHeroExamStatus();

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mqDesktop = window.matchMedia(DESKTOP_LG_QUERY);
    const mqMotion = window.matchMedia(REDUCED_MOTION_QUERY);

    const onDesktopChange = (e: MediaQueryListEvent) => setIsDesktopLg(e.matches);
    const onMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);

    setIsDesktopLg(mqDesktop.matches);
    setReducedMotion(mqMotion.matches);

    if (typeof mqDesktop.addEventListener === 'function') {
      mqDesktop.addEventListener('change', onDesktopChange);
      mqMotion.addEventListener('change', onMotionChange);
      return () => {
        mqDesktop.removeEventListener('change', onDesktopChange);
        mqMotion.removeEventListener('change', onMotionChange);
      };
    }

    mqDesktop.addListener(onDesktopChange);
    mqMotion.addListener(onMotionChange);
    return () => {
      mqDesktop.removeListener(onDesktopChange);
      mqMotion.removeListener(onMotionChange);
    };
  }, []);

  // Pause WebGL frameloop when hero is scrolled out of view
  useEffect(() => {
    if (!isDesktopLg) return;
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === 'undefined') return;

    const io = new IntersectionObserver(
      (entries) => {
        setIsHeroVisible(entries[0]?.isIntersecting ?? true);
      },
      { threshold: 0 }
    );
    io.observe(section);
    return () => io.disconnect();
  }, [isDesktopLg]);

  const measureCard = useCallback(() => {
    const section = sectionRef.current;
    const card = cardWrapRef.current;
    if (!section || !card) return;

    const W = section.clientWidth;
    const H = section.clientHeight;
    if (W <= 0 || H <= 0) return;

    const worldW = WORLD_H * (W / H);
    const a = card.getBoundingClientRect();
    const b = section.getBoundingClientRect();
    if (a.width <= 0 || a.height <= 0) return;

    const next: CardWorldRect = {
      x: ((a.left - b.left + a.width / 2) / W - 0.5) * worldW,
      y: (0.5 - (a.top - b.top + a.height / 2) / H) * WORLD_H,
      w: (a.width / W) * worldW,
      h: (a.height / H) * WORLD_H,
    };

    setCardRect((prev) => {
      if (
        prev &&
        Math.abs(prev.x - next.x) < 0.001 &&
        Math.abs(prev.y - next.y) < 0.001 &&
        Math.abs(prev.w - next.w) < 0.001 &&
        Math.abs(prev.h - next.h) < 0.001
      ) {
        return prev;
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (!isDesktopLg) return;
    const section = sectionRef.current;
    const card = cardWrapRef.current;
    const revealContainer = revealWrapRef.current;
    if (!section || !card) return;

    measureCard();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measureCard);
      ro.observe(section);
      ro.observe(card);
    }

    const onTransitionEnd = (e: TransitionEvent) => {
      if (e.propertyName === 'transform') {
        measureCard();
      }
    };
    revealContainer?.addEventListener('transitionend', onTransitionEnd);
    window.addEventListener('resize', measureCard, { passive: true });

    // Re-measure after Reveal transition completes (140ms delay + 520ms duration)
    const fallbackTimer = window.setTimeout(measureCard, 720);

    return () => {
      ro?.disconnect();
      revealContainer?.removeEventListener('transitionend', onTransitionEnd);
      window.removeEventListener('resize', measureCard);
      window.clearTimeout(fallbackTimer);
    };
  }, [isDesktopLg, measureCard]);

  const hasActiveSession = Boolean(activeSession);

  useEffect(() => {
    if (!isDesktopLg) return;
    measureCard();
  }, [isDesktopLg, hasActiveSession, measureCard]);

  return (
    <>
      {/* Contextual Active Session Banner (placed above 3D hero section so tiles never overlap it) */}
      {activeSession && (
        <div className="relative z-20 mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6 sm:pt-5">
          <div className="mx-auto max-w-2xl rounded-2xl border border-amber-500/35 bg-amber-50/90 px-3.5 py-2.5 shadow-xs backdrop-blur-md dark:bg-amber-500/12 sm:px-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/18 text-amber-700 dark:text-amber-300">
                  <Clock className="h-4 w-4" />
                </span>
                <div className="text-xs sm:text-sm">
                  <div className="font-bold text-slate-900 dark:text-obs-text">
                    Sesi Ujian Aktif Terdeteksi
                  </div>
                  <div className="text-slate-600 dark:text-obs-text-secondary">
                    {activeSession.title} • Sisa{' '}
                    <span className="tabular-nums-mono font-bold text-amber-700 dark:text-amber-300">
                      {formatCountdown(activeSession.remainingSeconds)}
                    </span>
                  </div>
                </div>
              </div>
              <Button size="sm" variant="warning" onClick={() => void handleResumeActive()}>
                Lanjutkan Ujian →
              </Button>
            </div>
          </div>
        </div>
      )}

      <section
        ref={sectionRef}
        className={`relative overflow-hidden pb-16 sm:pb-24 lg:flex lg:items-center ${
          hasActiveSession
            ? 'pt-8 sm:pt-10 lg:min-h-[calc(100vh-140px)] lg:py-14'
            : 'pt-10 sm:pt-16 lg:min-h-[calc(100vh-64px)] lg:py-16'
        }`}
      >
        {isDesktopLg && (
          <HeroSceneErrorBoundary>
            <Suspense fallback={null}>
              <HeroScene
                theme={theme}
                statuses={statuses}
                activeQuestion={activeQuestion}
                activeTileStatus={activeTileStatus}
                pulseVersion={pulseVersion}
                cardRect={cardRect}
                reducedMotion={reducedMotion}
                isVisible={isHeroVisible}
              />
            </Suspense>
          </HeroSceneErrorBoundary>
        )}

        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="grid items-start gap-10 lg:grid-cols-12 lg:items-center lg:gap-9">
          {/* Hero Copy & CTAs */}
          <div className="text-center lg:col-span-6 lg:text-left">
            <Reveal immediate delay={0}>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/10 px-3.5 py-1.5 text-xs font-bold text-brand dark:border-brand/35 dark:bg-brand/15 dark:text-brand-tint">
                <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-obs-accent" />
                100% Browser &amp; Offline PWA • Tanpa Login
              </div>

              <h1 className="font-sans text-3xl font-light leading-[1.16] tracking-tight text-slate-900 dark:text-obs-text sm:text-4xl lg:text-[46px]">
                Latihan{' '}
                <span className="font-mono font-extrabold">Ujian</span>{' '}
                CBT &amp; CAT{' '}
                <span className="font-serif text-[1.06em] font-medium italic tracking-[-0.015em]">
                  Realistis
                </span>{' '}
                Langsung di{' '}
                <span className="font-mono font-extrabold">Browser</span>
              </h1>
            </Reveal>

            <Reveal immediate delay={90}>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-obs-text-secondary sm:text-base lg:mx-0">
                Simulasikan{' '}
                <strong className="text-slate-900 dark:text-obs-text">CPNS SKD/SKB 2026</strong>,{' '}
                <strong className="text-slate-900 dark:text-obs-text">UTBK-SNBT 7 Subtes</strong>,
                hingga <strong className="text-slate-900 dark:text-obs-text">Tes IQ Figural</strong>{' '}
                dengan tampilan gaya CAT BKN, import soal massal Excel/ZIP, rumus LaTeX, dan
                analitik passing grade—seluruh data tersimpan aman 100% di perangkatmu.
              </p>

              <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
                <Button
                  size="lg"
                  variant="primary"
                  icon={<LayoutDashboard className="h-4 w-4" />}
                  onClick={goToDashboard}
                  className="w-full sm:w-auto"
                >
                  {isReturningUser ? 'Lanjut ke Dashboard' : 'Masuk ke Dashboard'}
                </Button>

                <Button
                  size="lg"
                  variant="secondary"
                  icon={<Play className="h-4 w-4 text-emerald-600 dark:text-obs-accent-tint" />}
                  onClick={openDemoModal}
                  className="w-full sm:w-auto"
                >
                  Coba 4 Paket Demo
                </Button>
              </div>
            </Reveal>

            {/* Trust Metrics */}
            <Reveal immediate delay={180}>
              <div className="mt-8 grid grid-cols-2 gap-4 border-t border-slate-900/8 pt-6 dark:border-white/8 sm:grid-cols-4">
                <div>
                  <div className="tabular-nums-mono text-lg font-extrabold text-slate-900 dark:text-obs-text">
                    4 Domain
                  </div>
                  <div className="text-xs text-slate-500 dark:text-obs-text-muted">
                    SKD, SKB, UTBK, IQ
                  </div>
                </div>
                <div>
                  <div className="tabular-nums-mono text-lg font-extrabold text-emerald-600 dark:text-obs-accent-tint">
                    100% Lokal
                  </div>
                  <div className="text-xs text-slate-500 dark:text-obs-text-muted">
                    IndexedDB Offline
                  </div>
                </div>
                <div>
                  <div className="tabular-nums-mono text-lg font-extrabold text-brand dark:text-brand-tint">
                    UI CAT BKN
                  </div>
                  <div className="text-xs text-slate-500 dark:text-obs-text-muted">
                    Simulasi Gaya CAT
                  </div>
                </div>
                <div>
                  <div className="tabular-nums-mono text-lg font-extrabold text-slate-900 dark:text-obs-text">
                    Zero Login
                  </div>
                  <div className="text-xs text-slate-500 dark:text-obs-text-muted">
                    Langsung Pakai
                  </div>
                </div>
              </div>
            </Reveal>
          </div>

          {/* Interactive Mini CBT Simulator & Legend */}
          <div ref={revealWrapRef} className="lg:col-span-6">
            <Reveal immediate delay={140}>
              <div ref={cardWrapRef}>
                <HeroMiniExam
                  onQuestionChange={handleQuestionChange}
                  onStatusChange={handleStatusChange}
                />
              </div>

              {/* Legend Pill (visible on desktop where 3D tile wall is mounted) */}
              <div
                aria-label="Ringkasan status peta soal"
                className="mx-auto mt-3.5 hidden w-max max-w-full flex-wrap items-center justify-center gap-x-3.5 gap-y-1 rounded-full border border-slate-900/6 bg-light-canvas px-3.5 py-1 text-[13px] font-medium text-slate-700 shadow-xs dark:border-white/8 dark:bg-obs-canvas dark:text-obs-text-secondary lg:flex"
              >
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <span className="h-2.5 w-2.5 rounded-[3px] bg-[#059669] dark:bg-[#10B981]" />
                  Benar {counts.benar}
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <span className="h-2.5 w-2.5 rounded-[3px] bg-[#E11D48] dark:bg-[#EF4444]" />
                  Salah {counts.salah}
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <span className="h-2.5 w-2.5 rounded-[3px] bg-[#FBBF24]" />
                  Ragu {counts.ragu}
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <span className="h-2.5 w-2.5 rounded-[3px] bg-[#94A3B8]" />
                  Kosong {counts.kosong}
                </span>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
      </section>
    </>
  );
}
