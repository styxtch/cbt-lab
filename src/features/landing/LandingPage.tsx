import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowRight,
  Check,
  Clock,
  Download,
  GraduationCap,
  LayoutDashboard,
  Moon,
  Play,
  ShieldCheck,
  Sun,
  WifiOff,
} from 'lucide-react';
import { db } from '../../db/database';
import { seedDemoPackages } from '../../db/demoSeed';
import { usePreferencesStore } from '../../stores/usePreferencesStore';
import { usePwaStore } from '../../stores/usePwaStore';
import { toast } from '../../stores/useToastStore';
import { Button } from '../../components/ui/Button';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { confirmResumeSession, type ResumeExamRouteState } from '../../utils/confirmResumeSession';
import { formatCountdown } from '../../utils/formatTime';
import { HeroMiniExam } from './components/HeroMiniExam';
import { InterfaceShowcase } from './components/InterfaceShowcase';
import { Reveal } from './components/Reveal';

export function LandingPage() {
  const navigate = useNavigate();
  const theme = usePreferencesStore((s) => s.theme);
  const toggleTheme = usePreferencesStore((s) => s.toggleTheme);
  const isOnline = usePwaStore((s) => s.isOnline);
  const installPrompt = usePwaStore((s) => s.installPrompt);
  const triggerInstall = usePwaStore((s) => s.triggerInstall);

  const [seeding, setSeeding] = useState(false);

  const localStatus = useLiveQuery(async () => {
    const [packageCount, completedCount, activeSessions] = await Promise.all([
      db.packages.count(),
      db.sessions.where('status').equals('SUBMITTED').count(),
      db.sessions.where('status').equals('IN_PROGRESS').toArray(),
    ]);
    const activeSession = activeSessions.sort((a, b) => b.startedAt - a.startedAt)[0] ?? null;
    return {
      hasLocalData: packageCount > 0 || completedCount > 0,
      packageCount,
      completedCount,
      activeSession,
    };
  }, []);

  const isReturningUser = localStatus?.hasLocalData ?? false;
  const activeSession = localStatus?.activeSession ?? null;

  const handleInstall = async () => {
    const res = await triggerInstall();
    if (res === 'dismissed') {
      toast.info(
        'Instalasi dibatalkan',
        'Kamu bisa meng-install CBT Lab kapan saja lewat menu Pengaturan.'
      );
    }
  };

  const handleResumeActive = async () => {
    if (!activeSession) return;
    const confirmed = await confirmResumeSession(activeSession);
    if (!confirmed) return;
    const state: ResumeExamRouteState = {
      showCountdown: true,
      countdownMode: 'RESUME',
      autoResumeAfterCountdown: true,
    };
    navigate(`/exam/${activeSession.id}`, { state });
  };

  const handleTryDemo = async () => {
    setSeeding(true);
    try {
      const res = await seedDemoPackages();
      if (res.alreadyExists) {
        toast.info(
          'Paket demo sudah tersedia',
          'Mengarahkan ke Dashboard untuk langsung mencoba latihan.'
        );
      } else {
        toast.success(
          '4 Paket demo berhasil dimuat',
          `${res.packagesCreated} paket (${res.questionsCreated} soal CPNS SKD/SKB, UTBK-SNBT & Tes IQ) siap dicoba.`
        );
      }
      navigate('/dashboard');
    } catch (err) {
      toast.error(
        'Gagal memuat paket demo',
        err instanceof Error ? err.message : 'Terjadi kesalahan.'
      );
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div
      id="top"
      className="landing-page-grid min-h-screen w-full overflow-x-clip text-slate-900 dark:text-obs-text"
    >
      {/* Sticky Glassmorphic Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-900/8 bg-[#F5F7FB]/85 backdrop-blur-xl dark:border-white/8 dark:bg-obs-canvas/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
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
            className="hidden items-center gap-6 text-[13.5px] font-semibold text-slate-600 dark:text-obs-text-secondary md:flex"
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
            <a href="#privasi" className="transition-colors hover:text-brand dark:hover:text-obs-text">
              Privasi Lokal
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {!isOnline && (
              <span
                title="Mode Offline aktif — aplikasi tetap berjalan dari cache lokal."
                className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/12 px-2.5 py-1 text-[11px] font-bold text-amber-800 dark:text-amber-300"
              >
                <WifiOff className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Offline</span>
              </span>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              title={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              className="flex h-9 w-9 items-center justify-center rounded-[11px] border border-slate-900/10 bg-white text-slate-600 shadow-2xs transition-colors hover:bg-light-elevated hover:text-slate-900 dark:border-white/10 dark:bg-obs-card dark:text-obs-text-secondary dark:shadow-none dark:hover:bg-obs-elevated dark:hover:text-obs-text"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {installPrompt && (
              <Button
                size="sm"
                variant="secondary"
                icon={<Download className="h-3.5 w-3.5" />}
                onClick={() => void handleInstall()}
                className="hidden sm:inline-flex"
              >
                Install PWA
              </Button>
            )}

            <Button
              size="sm"
              variant="primary"
              onClick={() => navigate('/dashboard')}
              className="sm:h-9 sm:px-4 sm:text-[13px]"
            >
              <span>{isReturningUser ? 'Lanjut ke Dashboard' : 'Buka Dashboard'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="relative overflow-hidden pt-10 pb-16 sm:pt-16 sm:pb-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          {/* Contextual Active Session Banner (only shown if user has an IN_PROGRESS exam in IndexedDB) */}
          {activeSession && (
            <div className="mx-auto mb-8 max-w-2xl rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5 sm:px-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/18 text-amber-700 dark:text-amber-300">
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
          )}

          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-9">
            {/* Hero Copy & CTAs */}
            <div className="text-center lg:col-span-6 lg:text-left">
              <Reveal immediate delay={0}>
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/10 px-3.5 py-1.5 text-xs font-bold text-brand dark:border-brand/35 dark:bg-brand/15 dark:text-brand-tint">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-obs-accent" />
                  100% Browser &amp; Offline PWA • Tanpa Login
                </div>

                <h1 className="text-3xl font-bold leading-[1.14] tracking-tight text-slate-900 dark:text-obs-text sm:text-4xl lg:text-[46px]">
                  Latihan Ujian{' '}
                  <span className="font-extrabold text-brand dark:text-brand-tint">
                    CBT &amp; CAT
                  </span>{' '}
                  <span className="font-editorial text-[1.06em] text-slate-900 dark:text-obs-text">
                    Realistis
                  </span>{' '}
                  Langsung di Browser
                </h1>
              </Reveal>

              <Reveal immediate delay={90}>
                <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-obs-text-secondary sm:text-base lg:mx-0">
                  Simulasikan{' '}
                  <strong className="text-slate-900 dark:text-obs-text">CPNS SKD/SKB 2026</strong>,{' '}
                  <strong className="text-slate-900 dark:text-obs-text">UTBK-SNBT 7 Subtes</strong>,
                  hingga <strong className="text-slate-900 dark:text-obs-text">Tes IQ Figural</strong>{' '}
                  dengan tampilan autentik ala BKN CAT, import soal massal Excel/ZIP, rumus LaTeX, dan
                  analitik passing grade—seluruh data tersimpan aman 100% di perangkatmu.
                </p>

                {/* Primary & Secondary CTAs */}
                <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
                  <Button
                    size="lg"
                    variant="primary"
                    icon={<LayoutDashboard className="h-4 w-4" />}
                    onClick={() => navigate('/dashboard')}
                    className="w-full sm:w-auto"
                  >
                    {isReturningUser ? 'Lanjut ke Dashboard' : 'Masuk ke Dashboard'}
                  </Button>

                  <Button
                    size="lg"
                    variant="secondary"
                    loading={seeding}
                    icon={<Play className="h-4 w-4 text-emerald-600 dark:text-obs-accent-tint" />}
                    onClick={() => void handleTryDemo()}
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
                      BKN CAT
                    </div>
                    <div className="text-xs text-slate-500 dark:text-obs-text-muted">
                      Mode Tampilan Asli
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

            {/* Interactive Mini CBT Simulator */}
            <Reveal immediate delay={140} className="lg:col-span-6">
              <HeroMiniExam />
            </Reveal>
          </div>
        </div>
      </section>

      {/* INTERACTIVE LIVE SHOWCASE */}
      <InterfaceShowcase />

      {/* BENTO GRID FITUR & CAKUPAN UJIAN */}
      <section id="fitur" className="py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal className="mx-auto max-w-2xl text-center">
            <div className="text-xs font-bold tracking-widest text-brand uppercase dark:text-brand-tint">
              Dirancang untuk Latihan Serius
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-obs-text sm:text-3xl">
              Satu Simulator untuk{' '}
              <span className="font-editorial text-[1.08em] text-brand dark:text-brand-tint">
                Berbagai Jenis Ujian
              </span>
            </h2>
          </Reveal>

          <div className="mt-10 grid gap-4 md:grid-cols-6">
            {/* Big Card 1: CPNS */}
            <Reveal delay={60} className="md:col-span-3">
              <div className="surface-card surface-card-interactive h-full rounded-2xl border border-slate-900/8 bg-white p-5 dark:border-white/8 dark:bg-obs-card">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-white btn-primary-shadow">
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-brand/12 px-2.5 py-1 text-xs font-bold text-brand dark:bg-brand/16 dark:text-brand-tint">
                    KepmenPANRB 674/2026
                  </span>
                </div>
                <h3 className="mt-4 text-base font-extrabold text-slate-900 dark:text-obs-text">
                  CPNS SKD &amp; SKB 2026
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-obs-text-secondary">
                  TWK, TIU (+5/0), dan TKP (bobot opsi 1–5) lengkap dengan 5 preset jalur formasi
                  (Umum, Cum Laude &amp; Diaspora, Disabilitas, Putra/Putri Papua, Olahragawan)
                  serta simulasi afirmasi SKB +10%.
                </p>
              </div>
            </Reveal>

            {/* Big Card 2: UTBK & IQ */}
            <Reveal delay={150} className="md:col-span-3">
              <div className="surface-card surface-card-interactive h-full rounded-2xl border border-slate-900/8 bg-white p-5 dark:border-white/8 dark:bg-obs-card">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white dark:bg-obs-accent">
                    <GraduationCap className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-emerald-500/14 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-obs-accent-tint">
                    7 Subtes + Figural
                  </span>
                </div>
                <h3 className="mt-4 text-base font-extrabold text-slate-900 dark:text-obs-text">
                  UTBK-SNBT &amp; Tes IQ Spasial
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-obs-text-secondary">
                  Mencakup TPS &amp; Literasi dengan estimasi skor skala 200–1000, serta Tes IQ
                  Verbal, Deret Numerik, dan pola Figural (mendukung gambar pada setiap opsi A–E).
                </p>
              </div>
            </Reveal>

            {/* Card 3: Import */}
            <Reveal delay={220} className="md:col-span-2">
              <div className="surface-card surface-card-interactive h-full rounded-2xl border border-slate-900/8 bg-white p-5 dark:border-white/8 dark:bg-obs-card">
                <div className="text-xs font-bold text-brand dark:text-brand-tint">
                  BANK SOAL FLEKSIBEL
                </div>
                <h3 className="mt-2 text-base font-extrabold text-slate-900 dark:text-obs-text">
                  Import Excel, CSV, JSON &amp; ZIP
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-obs-text-secondary sm:text-sm">
                  Unduh template siap pakai, unggah soal massal beserta folder gambar lokal dalam 1
                  arsip ZIP, lengkap dengan validasi baris demi baris.
                </p>
              </div>
            </Reveal>

            {/* Card 4: LaTeX & Media */}
            <Reveal delay={300} className="md:col-span-2">
              <div className="surface-card surface-card-interactive h-full rounded-2xl border border-slate-900/8 bg-white p-5 dark:border-white/8 dark:bg-obs-card">
                <div className="text-xs font-bold text-violet-600 dark:text-violet-400">
                  EDITOR SOAL LENGKAP
                </div>
                <h3 className="mt-2 text-base font-extrabold text-slate-900 dark:text-obs-text">
                  Rumus LaTeX &amp; Paste Gambar
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-obs-text-secondary sm:text-sm">
                  Tulis rumus matematika offline dengan sintaks{' '}
                  <code className="tabular-nums-mono rounded bg-light-elevated px-1 py-0.5 dark:bg-obs-elevated">
                    $...$
                  </code>{' '}
                  (KaTeX) dan tempel gambar langsung lewat{' '}
                  <code className="tabular-nums-mono rounded bg-light-elevated px-1 py-0.5 dark:bg-obs-elevated">
                    Ctrl+V
                  </code>{' '}
                  dengan kompresi otomatis.
                </p>
              </div>
            </Reveal>

            {/* Card 5: Stopwatch & Custom */}
            <Reveal delay={380} className="md:col-span-2">
              <div className="surface-card surface-card-interactive h-full rounded-2xl border border-slate-900/8 bg-white p-5 dark:border-white/8 dark:bg-obs-card">
                <div className="text-xs font-bold text-amber-700 dark:text-amber-300">
                  ANALITIK MENDALAM
                </div>
                <h3 className="mt-2 text-base font-extrabold text-slate-900 dark:text-obs-text">
                  Stopwatch &amp; Latihan Custom
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-obs-text-secondary sm:text-sm">
                  Lacak durasi per soal (tercepat &amp; terlama), racik latihan custom per kategori,
                  acak urutan soal/opsi, dan review pembahasan kapan saja.
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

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
              <div className="surface-card h-full rounded-2xl border border-slate-900/8 bg-white p-5 dark:border-white/8 dark:bg-obs-card">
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
              <div className="surface-card h-full rounded-2xl border border-slate-900/8 bg-white p-5 dark:border-white/8 dark:bg-obs-card">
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
              <div className="surface-card h-full rounded-2xl border border-slate-900/8 bg-white p-5 dark:border-white/8 dark:bg-obs-card">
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

      {/* PRIVASI & OFFLINE-FIRST HIGHLIGHT */}
      <section id="privasi" className="py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <div className="surface-card overflow-hidden rounded-3xl border border-slate-900/8 bg-white p-6 dark:border-white/8 dark:bg-obs-card sm:p-8 lg:p-10">
              <div className="grid items-center gap-8 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/14 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-obs-accent-tint">
                    Privasi Maksimal • Offline-First PWA
                  </div>
                  <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-obs-text sm:text-3xl">
                    Data Bank Soal &amp; Hasil Ujianmu{' '}
                    <span className="font-editorial text-[1.07em] text-emerald-600 dark:text-obs-accent-tint">
                      Sepenuhnya Milikmu
                    </span>
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-obs-text-secondary">
                    CBT Lab berjalan 100% di sisi browser menggunakan{' '}
                    <strong className="text-slate-900 dark:text-obs-text">IndexedDB</strong> dan{' '}
                    <strong className="text-slate-900 dark:text-obs-text">
                      Service Worker (PWA)
                    </strong>
                    . Tidak ada akun, tidak ada pelacakan server, dan tetap bisa dipakai belajar
                    saat koneksi internet terputus.
                  </p>
                  <div className="mt-5 grid gap-2.5 text-xs sm:grid-cols-2 sm:text-sm">
                    {[
                      'Tanpa daftar akun / email',
                      'Tetap jalan 100% offline',
                      'Backup & Restore JSON kapan saja',
                      'Ekspor paket soal untuk dibagikan',
                    ].map((item) => (
                      <div
                        key={item}
                        className="flex items-center gap-2 font-medium text-slate-800 dark:text-obs-text"
                      >
                        <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-obs-accent-tint" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <Reveal delay={140} className="lg:col-span-5">
                  <div className="rounded-2xl border border-slate-900/8 bg-light-elevated/80 p-5 text-center dark:border-white/8 dark:bg-obs-elevated/80">
                    <div className="text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-obs-text-muted">
                      Siap Mulai Latihan Hari Ini?
                    </div>
                    <div className="mt-2 text-lg font-extrabold text-slate-900 dark:text-obs-text">
                      Masuk ke Workspace CBT Lab
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-obs-text-secondary">
                      Langsung buka Dashboard tanpa proses registrasi.
                    </p>
                    <Button
                      size="lg"
                      variant="primary"
                      onClick={() => navigate('/dashboard')}
                      className="mt-5 w-full"
                    >
                      <span>
                        {isReturningUser ? 'Lanjut ke Dashboard' : 'Buka Dashboard Sekarang'}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </Reveal>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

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
