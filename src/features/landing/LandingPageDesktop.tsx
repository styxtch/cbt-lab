import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  Moon,
  Sun,
  WifiOff,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { BrandLogo } from '../../components/ui/BrandLogo';
import type { LandingState } from './useLandingState';
import { HeroSection } from './hero/HeroSection';
import { InterfaceShowcase } from './components/InterfaceShowcase';
import { LandingFaqSection } from './components/LandingFaqSection';
import { LandingInteractiveBento } from './components/LandingInteractiveBento';
import { LocalPrivacyInspector } from './components/LocalPrivacyInspector';
import { Reveal } from './components/Reveal';

interface LandingPageDesktopProps {
  state: LandingState;
}

export function LandingPageDesktop({ state }: LandingPageDesktopProps) {
  const {
    theme,
    toggleTheme,
    isOnline,
    hasInstallPrompt,
    isReturningUser,
    goToDashboard,
    handleInstall,
  } = state;

  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div
      id="top"
      className="landing-page-grid min-h-screen w-full overflow-x-clip text-slate-900 dark:text-obs-text"
    >
      {/* Floating Glass Pill Navbar (morphs smoothly on scroll) */}
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
        <div
          className={`mx-auto flex items-center justify-between gap-3 border backdrop-blur-md transition-all duration-300 ease-out ${
            isScrolled
              ? 'max-w-4xl rounded-full border-slate-900/10 bg-white/88 px-4 py-2 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.05)] dark:border-white/12 dark:bg-obs-card/88 dark:shadow-[0_14px_36px_-8px_rgba(0,0,0,0.65)] sm:px-5'
              : 'max-w-6xl rounded-2xl border-transparent bg-transparent px-2 py-2 sm:px-4'
          }`}
        >
          <a href="#top" className="flex items-center gap-2.5">
            <BrandLogo className="h-9 w-9 btn-primary-shadow rounded-[11px]" />
            <div className="leading-tight">
              <div className="text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
                CBT Lab
              </div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-obs-text-muted">
                Exam Simulator
              </div>
            </div>
          </a>

          <nav
            aria-label="Navigasi landing page"
            className="hidden items-center gap-5 text-[13.5px] font-semibold text-slate-600 dark:text-obs-text-secondary md:flex"
          >
            <a href="#preview" className="transition-colors hover:text-brand dark:hover:text-obs-text">
              Tampilan App
            </a>
            <a href="#fitur" className="transition-colors hover:text-brand dark:hover:text-obs-text">
              Fitur &amp; Ujian
            </a>
            <a
              href="#cara-kerja"
              className="transition-colors hover:text-brand dark:hover:text-obs-text"
            >
              Cara Kerja
            </a>
            <a href="#faq" className="transition-colors hover:text-brand dark:hover:text-obs-text">
              FAQ
            </a>
            <a href="#privasi" className="transition-colors hover:text-brand dark:hover:text-obs-text">
              Privasi Lokal
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {!isOnline && (
              <span
                title="Mode Offline aktif — aplikasi tetap berjalan dari cache lokal."
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/12 px-2.5 py-1 text-[11.5px] font-bold text-amber-800 dark:border-[#F59E0B]/32 dark:bg-[#F59E0B]/14 dark:text-[#FBBF24]"
              >
                <WifiOff className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden lg:inline">Offline Lokal</span>
                <span className="lg:hidden">Offline</span>
              </span>
            )}

            {hasInstallPrompt && (
              <Button
                size="sm"
                variant="secondary"
                icon={<Download className="h-3.5 w-3.5" />}
                onClick={() => void handleInstall()}
              >
                <span className="hidden sm:inline">Install App</span>
                <span className="sm:hidden">Install</span>
              </Button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              title={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              className={`flex h-[38px] w-[38px] items-center justify-center border border-slate-900/10 bg-white text-slate-600 shadow-xs transition-all hover:bg-light-elevated hover:text-slate-900 dark:border-white/10 dark:bg-obs-card dark:text-obs-text-secondary dark:shadow-none dark:hover:bg-obs-elevated dark:hover:text-obs-text ${
                isScrolled ? 'rounded-full' : 'rounded-[11px]'
              }`}
            >
              {theme === 'dark' ? <Sun className="h-[17px] w-[17px]" /> : <Moon className="h-[17px] w-[17px]" />}
            </button>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <HeroSection state={state} />

      {/* INTERACTIVE LIVE SHOWCASE */}
      <InterfaceShowcase />

      {/* INTERACTIVE BENTO FITUR, PASSING GRADE SIMULATOR & FANNED DOMAIN CARDS */}
      <LandingInteractiveBento />

      {/* CARA KERJA (3 STEPS) */}
      <section id="cara-kerja" className="py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal className="mb-8 text-center">
            <div className="text-xs font-bold tracking-widest text-brand uppercase dark:text-brand-tint">
              Mulai dalam 30 Detik
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-obs-text sm:text-3xl">
              Alur Latihan{' '}
              <span className="font-editorial text-[1.08em] text-brand dark:text-brand-tint">
                Tanpa Ribet
              </span>
            </h2>
          </Reveal>

          <div className="grid gap-4 sm:grid-cols-3">
            <Reveal delay={60}>
              <div className="landing-elevated-card surface-card-interactive h-full rounded-2xl border border-slate-900/8 bg-white p-5 dark:border-white/8 dark:bg-obs-card">
                <div className="tabular-nums-mono inline-flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-sm font-extrabold text-white">
                  01
                </div>
                <h3 className="mt-3 text-sm font-extrabold text-slate-900 dark:text-obs-text sm:text-base">
                  Muat Demo atau Import Soal
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-obs-text-secondary sm:text-sm">
                  Klik 1 tombol untuk memuat 4 paket demo bawaan, atau unggah bank soal milikmu
                  sendiri (.xlsx, .csv, .json, atau .zip).
                </p>
              </div>
            </Reveal>

            <Reveal delay={160}>
              <div className="landing-elevated-card surface-card-interactive h-full rounded-2xl border border-slate-900/8 bg-white p-5 dark:border-white/8 dark:bg-obs-card">
                <div className="tabular-nums-mono inline-flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-sm font-extrabold text-white">
                  02
                </div>
                <h3 className="mt-3 text-sm font-extrabold text-slate-900 dark:text-obs-text sm:text-base">
                  Simulasi dengan Timer &amp; Auto-Save
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-obs-text-secondary sm:text-sm">
                  Pilih tampilan Modern atau BKN CAT. Aman dari refresh mendadak karena jawaban
                  &amp; sisa waktu tersimpan otomatis di IndexedDB.
                </p>
              </div>
            </Reveal>

            <Reveal delay={260}>
              <div className="landing-elevated-card surface-card-interactive h-full rounded-2xl border border-slate-900/8 bg-white p-5 dark:border-white/8 dark:bg-obs-card">
                <div className="tabular-nums-mono inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-sm font-extrabold text-white dark:bg-obs-accent">
                  03
                </div>
                <h3 className="mt-3 text-sm font-extrabold text-slate-900 dark:text-obs-text sm:text-base">
                  Evaluasi Scorecard &amp; Pembahasan
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-obs-text-secondary sm:text-sm">
                  Cek kelulusan passing grade, grafik tren nilai, kelemahan per sub-materi, dan baca
                  pembahasan lengkapnya.
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <LandingFaqSection />

      {/* PRIVASI & OFFLINE-FIRST BROWSER INSPECTOR */}
      <LocalPrivacyInspector
        isReturningUser={isReturningUser}
        onGoToDashboard={goToDashboard}
      />

      {/* FOOTER */}
      <footer className="border-t border-slate-900/8 py-8 text-xs text-slate-500 dark:border-white/8 dark:text-obs-text-muted">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-900 dark:text-obs-text">CBT Lab</span>
            <span>• Exam &amp; Tryout Simulator (Offline PWA)</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-semibold">
            <Link to="/dashboard" className="hover:text-brand dark:hover:text-obs-text">
              Dashboard
            </Link>
            <Link to="/exam/setup" className="hover:text-brand dark:hover:text-obs-text">
              Mulai Ujian
            </Link>
            <Link to="/bank-soal" className="hover:text-brand dark:hover:text-obs-text">
              Bank Soal
            </Link>
            <Link to="/settings" className="hover:text-brand dark:hover:text-obs-text">
              Pengaturan
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
