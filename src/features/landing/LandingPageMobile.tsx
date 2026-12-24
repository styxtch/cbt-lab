import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Clock,
  Download,
  FileUp,
  GraduationCap,
  LayoutDashboard,
  Moon,
  Play,
  ShieldCheck,
  Sigma,
  Sun,
  WifiOff,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { formatCountdown } from '../../utils/formatTime';
import type { LandingState } from './useLandingState';
import { LandingFaqSection } from './components/LandingFaqSection';
import { MobileMiniExam } from './components/MobileMiniExam';

interface LandingPageMobileProps {
  state: LandingState;
}

const FEATURE_CARDS = [
  {
    id: 'cpns',
    icon: ShieldCheck,
    iconBg: 'bg-brand text-white btn-primary-shadow',
    tag: 'KepmenPANRB 674/2026',
    tagClass: 'bg-brand/12 text-brand dark:bg-brand/18 dark:text-brand-tint',
    title: 'CPNS SKD & SKB 2026',
    desc: 'Simulasi gaya CAT BKN, TWK/TIU/TKP (skala 1–5), 5 preset formasi & analitik passing grade.',
  },
  {
    id: 'utbk',
    icon: GraduationCap,
    iconBg: 'bg-emerald-600 text-white dark:bg-obs-accent',
    tag: '7 Subtes + Figural',
    tagClass: 'bg-emerald-500/14 text-emerald-700 dark:text-obs-accent-tint',
    title: 'UTBK-SNBT & Tes IQ',
    desc: 'Estimasi skor skala 200–1000, Tes IQ verbal & numerik, serta soal figural dengan gambar di tiap opsi.',
  },
  {
    id: 'import',
    icon: FileUp,
    iconBg: 'bg-sky-600 text-white',
    tag: 'Excel · CSV · ZIP',
    tagClass: 'bg-sky-500/14 text-sky-700 dark:text-sky-300',
    title: 'Import Bank Soal Massal',
    desc: 'Unduh template siap pakai, unggah ratusan soal + folder gambar dalam 1 arsip ZIP tervalidasi.',
  },
  {
    id: 'latex',
    icon: Sigma,
    iconBg: 'bg-violet-600 text-white',
    tag: 'KaTeX & Stopwatch',
    tagClass: 'bg-violet-500/14 text-violet-700 dark:text-violet-300',
    title: 'Rumus LaTeX & Analitik',
    desc: 'Render rumus matematika 100% offline, stopwatch per soal, acak opsi, dan review pembahasan lengkap.',
  },
] as const;

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Muat Demo atau Import Soal',
    desc: 'Aktifkan 4 paket demo dalam 1 ketuk, atau unggah bank soalmu (.xlsx, .csv, .json, .zip).',
    accent: 'bg-brand text-white',
  },
  {
    num: '02',
    title: 'Simulasi dengan Auto-Save',
    desc: 'Pilih tampilan Modern atau BKN CAT. Jawaban & sisa waktu aman tersimpan di perangkat.',
    accent: 'bg-brand text-white',
  },
  {
    num: '03',
    title: 'Evaluasi Skor & Pembahasan',
    desc: 'Cek status passing grade, tren nilai, durasi per soal, dan pelajari pembahasan lengkapnya.',
    accent: 'bg-emerald-600 text-white dark:bg-obs-accent',
  },
] as const;

const PRIVACY_POINTS = [
  'Tanpa daftar akun',
  'Jalan 100% offline',
  'Backup & restore JSON',
  'Ekspor paket soal',
] as const;

export function LandingPageMobile({ state }: LandingPageMobileProps) {
  const {
    theme,
    toggleTheme,
    isOnline,
    hasInstallPrompt,
    isReturningUser,
    activeSession,
    goToDashboard,
    openDemoModal,
    handleInstall,
    handleResumeActive,
  } = state;

  const carouselRef = useRef<HTMLDivElement>(null);
  const [activeFeatureIdx, setActiveFeatureIdx] = useState(0);

  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el) return;
    const cardWidth = el.clientWidth * 0.82;
    if (cardWidth <= 0) return;
    const idx = Math.min(
      FEATURE_CARDS.length - 1,
      Math.max(0, Math.round(el.scrollLeft / cardWidth))
    );
    setActiveFeatureIdx(idx);
  };

  return (
    <div
      id="top"
      className="landing-page-grid min-h-screen w-full overflow-x-clip text-slate-900 dark:text-obs-text"
    >
      {/* Compact Sticky Topbar */}
      <header className="sticky top-0 z-40 border-b border-slate-900/8 bg-[#F5F7FB]/94 backdrop-blur-sm dark:border-white/8 dark:bg-obs-canvas/92">
        <div className="flex h-14 items-center justify-between gap-2 px-4">
          <a href="#top" className="flex items-center gap-2.5">
            <BrandLogo className="h-8 w-8 btn-primary-shadow rounded-[10px]" />
            <span className="text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
              CBT Lab
            </span>
          </a>

          <div className="flex items-center gap-2">
            {!isOnline && (
              <span
                title="Mode Offline aktif — aplikasi tetap berjalan dari penyimpanan lokal."
                className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/12 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:border-[#F59E0B]/32 dark:bg-[#F59E0B]/14 dark:text-[#FBBF24]"
              >
                <WifiOff className="h-3 w-3 shrink-0" />
                Offline
              </span>
            )}

            {hasInstallPrompt && (
              <Button
                size="sm"
                variant="secondary"
                icon={<Download className="h-3.5 w-3.5" />}
                onClick={() => void handleInstall()}
              >
                Install
              </Button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-slate-900/10 bg-white text-slate-600 shadow-xs transition-colors active:scale-95 dark:border-white/10 dark:bg-obs-card dark:text-obs-text-secondary dark:shadow-none"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 pb-10">
        {/* Compact Active Session Strip */}
        {activeSession && (
          <div className="mt-3.5 flex items-center justify-between gap-2.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/18 text-amber-700 dark:text-amber-300">
                <Clock className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-slate-900 dark:text-obs-text">
                  {activeSession.title}
                </div>
                <div className="tabular-nums-mono text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                  Sisa {formatCountdown(activeSession.remainingSeconds)}
                </div>
              </div>
            </div>
            <Button
              size="sm"
              variant="warning"
              className="shrink-0"
              onClick={() => void handleResumeActive()}
            >
              Lanjut
            </Button>
          </div>
        )}

        {/* HERO — Designed to fit cleanly above the fold */}
        <section className="pt-6 pb-7">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-brand/25 bg-brand/10 px-3 py-1 text-[11.5px] font-bold text-brand dark:border-brand/35 dark:bg-brand/15 dark:text-brand-tint">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-obs-accent" />
            100% Offline PWA • Tanpa Login
          </div>

          <h1 className="mt-3.5 text-[28px] font-bold leading-[1.15] tracking-tight text-slate-900 dark:text-obs-text">
            Latihan{' '}
            <span className="font-extrabold text-brand dark:text-brand-tint">CBT &amp; CAT</span>{' '}
            <span className="font-editorial text-[1.06em]">Realistis</span> di Perangkatmu
          </h1>

          <p className="mt-2.5 text-[13.5px] leading-relaxed text-slate-600 dark:text-obs-text-secondary">
            Simulasi <strong className="text-slate-900 dark:text-obs-text">CPNS SKD/SKB</strong>,{' '}
            <strong className="text-slate-900 dark:text-obs-text">UTBK-SNBT</strong>, dan{' '}
            <strong className="text-slate-900 dark:text-obs-text">Tes IQ</strong> dengan tampilan
            gaya CAT BKN &amp; analitik skor—tersimpan aman 100% lokal.
          </p>

          {/* Primary & Secondary Full-Width CTAs */}
          <div className="mt-5 flex flex-col gap-2.5">
            <Button
              size="lg"
              variant="primary"
              icon={<LayoutDashboard className="h-4 w-4" />}
              onClick={goToDashboard}
              className="h-12 w-full rounded-2xl text-sm"
            >
              {isReturningUser ? 'Lanjut ke Dashboard' : 'Masuk ke Dashboard'}
            </Button>

            <Button
              size="lg"
              variant="secondary"
              icon={<Play className="h-4 w-4 text-emerald-600 dark:text-obs-accent-tint" />}
              onClick={openDemoModal}
              className="h-11 w-full rounded-2xl text-sm"
            >
              Coba 4 Paket Demo
            </Button>
          </div>

          {/* Compact 4-Metric Strip */}
          <div className="mt-6 grid grid-cols-4 gap-2 rounded-2xl border border-slate-900/8 bg-white/80 px-2 py-3 text-center backdrop-blur-xs dark:border-white/8 dark:bg-obs-card/80">
            <div>
              <div className="tabular-nums-mono text-[13px] font-extrabold text-slate-900 dark:text-obs-text">
                4 Domain
              </div>
              <div className="mt-0.5 text-[10px] font-medium text-slate-500 dark:text-obs-text-muted">
                SKD·UTBK·IQ
              </div>
            </div>
            <div className="border-l border-slate-900/8 dark:border-white/8">
              <div className="tabular-nums-mono text-[13px] font-extrabold text-emerald-600 dark:text-obs-accent-tint">
                Lokal
              </div>
              <div className="mt-0.5 text-[10px] font-medium text-slate-500 dark:text-obs-text-muted">
                Offline PWA
              </div>
            </div>
            <div className="border-l border-slate-900/8 dark:border-white/8">
              <div className="tabular-nums-mono text-[13px] font-extrabold text-brand dark:text-brand-tint">
                CAT UI
              </div>
              <div className="mt-0.5 text-[10px] font-medium text-slate-500 dark:text-obs-text-muted">
                Gaya CAT BKN
              </div>
            </div>
            <div className="border-l border-slate-900/8 dark:border-white/8">
              <div className="tabular-nums-mono text-[13px] font-extrabold text-slate-900 dark:text-obs-text">
                0 Login
              </div>
              <div className="mt-0.5 text-[10px] font-medium text-slate-500 dark:text-obs-text-muted">
                Langsung
              </div>
            </div>
          </div>
        </section>

        {/* SLIM INTERACTIVE MINI EXAM */}
        <section className="py-5">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <div>
              <div className="text-[10.5px] font-bold tracking-widest text-brand uppercase dark:text-brand-tint">
                Coba Langsung
              </div>
              <h2 className="mt-0.5 text-lg font-bold tracking-tight text-slate-900 dark:text-obs-text">
                Uji Coba 1 Soal Interaktif
              </h2>
            </div>
            <span className="text-[11px] font-medium text-slate-400 dark:text-obs-text-muted">
              KaTeX Offline
            </span>
          </div>

          <MobileMiniExam />
        </section>

        {/* HORIZONTAL SWIPEABLE FEATURE CAROUSEL */}
        <section id="fitur" className="py-5">
          <div className="mb-3 flex items-end justify-between gap-2">
            <div>
              <div className="text-[10.5px] font-bold tracking-widest text-brand uppercase dark:text-brand-tint">
                Cakupan Ujian
              </div>
              <h2 className="mt-0.5 text-lg font-bold tracking-tight text-slate-900 dark:text-obs-text">
                Fitur Utama CBT Lab
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-slate-400 dark:text-obs-text-muted">
              Geser →
            </span>
          </div>

          <div
            ref={carouselRef}
            onScroll={handleCarouselScroll}
            className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1"
          >
            {FEATURE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.id}
                  className="surface-card flex w-[82vw] max-w-[300px] shrink-0 snap-start flex-col justify-between rounded-2xl border border-slate-900/8 bg-white p-4 dark:border-white/8 dark:bg-obs-card"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.iconBg}`}
                      >
                        <Icon className="h-[18px] w-[18px]" />
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${card.tagClass}`}
                      >
                        {card.tag}
                      </span>
                    </div>
                    <h3 className="mt-3 text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
                      {card.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-obs-text-secondary">
                      {card.desc}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Carousel Dots */}
          <div className="mt-3 flex items-center justify-center gap-1.5" aria-hidden="true">
            {FEATURE_CARDS.map((card, idx) => (
              <span
                key={card.id}
                className={`h-1.5 rounded-full transition-all duration-200 ${
                  idx === activeFeatureIdx
                    ? 'w-5 bg-brand dark:bg-brand-tint'
                    : 'w-1.5 bg-slate-300 dark:bg-white/20'
                }`}
              />
            ))}
          </div>
        </section>

        {/* COMPACT 3-STEP VERTICAL TIMELINE */}
        <section id="cara-kerja" className="py-5">
          <div className="mb-3.5">
            <div className="text-[10.5px] font-bold tracking-widest text-brand uppercase dark:text-brand-tint">
              Alur Singkat
            </div>
            <h2 className="mt-0.5 text-lg font-bold tracking-tight text-slate-900 dark:text-obs-text">
              Mulai Latihan dalam{' '}
              <span className="font-editorial text-[1.06em] text-brand dark:text-brand-tint">
                3 Langkah
              </span>
            </h2>
          </div>

          <ol className="relative space-y-4 pl-10">
            <div
              aria-hidden="true"
              className="absolute left-[15px] top-3 bottom-3 w-px bg-slate-900/10 dark:bg-white/10"
            />
            {WORKFLOW_STEPS.map((step) => (
              <li key={step.num} className="relative">
                <span
                  className={`tabular-nums-mono absolute -left-10 top-0.5 flex h-8 w-8 items-center justify-center rounded-xl text-xs font-extrabold shadow-2xs ${step.accent}`}
                >
                  {step.num}
                </span>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-obs-text">
                  {step.title}
                </h3>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-obs-text-secondary">
                  {step.desc}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* COMPACT FAQ ACCORDION */}
        <LandingFaqSection compact />

        {/* COMPACT PRIVACY & CLOSING CTA */}
        <section id="privasi" className="pt-5 pb-2">
          <div className="surface-card rounded-2xl border border-slate-900/8 bg-white p-5 dark:border-white/8 dark:bg-obs-card">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/14 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-obs-accent-tint">
              Privasi Lokal • Offline-First
            </div>
            <h2 className="mt-2.5 text-lg font-bold leading-snug tracking-tight text-slate-900 dark:text-obs-text">
              Data Soal &amp; Hasil Ujianmu{' '}
              <span className="font-editorial text-[1.06em] text-emerald-600 dark:text-obs-accent-tint">
                Sepenuhnya Milikmu
              </span>
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-obs-text-secondary">
              Berjalan lokal di browser dengan IndexedDB &amp; Service Worker tanpa pelacakan
              server.
            </p>

            <div className="mt-3.5 grid grid-cols-2 gap-2 text-xs">
              {PRIVACY_POINTS.map((point) => (
                <div
                  key={point}
                  className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-obs-text"
                >
                  <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-obs-accent-tint" />
                  <span>{point}</span>
                </div>
              ))}
            </div>

            <Button
              size="lg"
              variant="primary"
              onClick={goToDashboard}
              className="mt-5 h-11 w-full rounded-xl text-sm"
            >
              <span>{isReturningUser ? 'Lanjut ke Dashboard' : 'Buka Dashboard Sekarang'}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-slate-900/8 px-4 py-5 text-[11.5px] text-slate-500 dark:border-white/8 dark:text-obs-text-muted">
        <div className="mx-auto flex max-w-lg flex-col items-center gap-2.5 text-center">
          <div className="flex flex-wrap items-center justify-center gap-4 font-semibold">
            <Link to="/dashboard" className="hover:text-brand dark:hover:text-obs-text">
              Dashboard
            </Link>
            <Link to="/exam/setup" className="hover:text-brand dark:hover:text-obs-text">
              Ujian
            </Link>
            <Link to="/bank-soal" className="hover:text-brand dark:hover:text-obs-text">
              Bank Soal
            </Link>
            <Link to="/settings" className="hover:text-brand dark:hover:text-obs-text">
              Setelan
            </Link>
          </div>
          <div>
            <span className="font-bold text-slate-800 dark:text-obs-text">CBT Lab</span> • Offline
            PWA Exam Simulator
          </div>
        </div>
      </footer>
    </div>
  );
}
