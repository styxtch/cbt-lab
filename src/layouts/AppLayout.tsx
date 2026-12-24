import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BookOpen,
  Download,
  History,
  LayoutDashboard,
  Moon,
  PenLine,
  PlayCircle,
  Settings,
  Sun,
  WifiOff,
} from 'lucide-react';
import { db } from '../db/database';
import { usePreferencesStore } from '../stores/usePreferencesStore';
import { usePwaStore } from '../stores/usePwaStore';
import { toast } from '../stores/useToastStore';
import { confirmResumeSession, type ResumeExamRouteState } from '../utils/confirmResumeSession';
import { isDemoPackage } from '../utils/sortPackages';
import { Button } from '../components/ui/Button';
import { BrandLogo } from '../components/ui/BrandLogo';

const MOBILE_NAV_ITEMS = [
  { to: '/dashboard', label: 'Beranda', icon: LayoutDashboard, end: true },
  { to: '/exam/setup', label: 'Ujian', icon: PlayCircle, end: false },
  { to: '/bank-soal', label: 'Bank Soal', icon: BookOpen, end: false },
  { to: '/history', label: 'Riwayat', icon: History, end: false },
  { to: '/settings', label: 'Setelan', icon: Settings, end: false },
];

function getSectionTitle(pathname: string): string {
  if (pathname === '/dashboard') return 'Dashboard';
  if (pathname.startsWith('/exam/setup')) return 'Mulai Ujian';
  if (pathname.startsWith('/bank-soal/import')) return 'Import Bank Soal';
  if (pathname.startsWith('/bank-soal/')) return 'Detail Paket Soal';
  if (pathname.startsWith('/bank-soal')) return 'Bank Soal';
  if (pathname.endsWith('/review')) return 'Review Pembahasan';
  if (pathname.startsWith('/history/')) return 'Hasil & Analisis';
  if (pathname.startsWith('/history')) return 'Riwayat & Hasil';
  if (pathname.startsWith('/settings')) return 'Pengaturan';
  return 'Dashboard';
}

export function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const theme = usePreferencesStore((s) => s.theme);
  const toggleTheme = usePreferencesStore((s) => s.toggleTheme);
  const hideDemoPackages = usePreferencesStore((s) => s.hideDemoPackages);
  const isOnline = usePwaStore((s) => s.isOnline);
  const installPrompt = usePwaStore((s) => s.installPrompt);
  const triggerInstall = usePwaStore((s) => s.triggerInstall);

  const sidebarMeta = useLiveQuery(async () => {
    const [packages, activeSessions] = await Promise.all([
      db.packages.toArray(),
      db.sessions.where('status').equals('IN_PROGRESS').toArray(),
    ]);
    const packageCount = hideDemoPackages
      ? packages.filter((p) => !isDemoPackage(p)).length
      : packages.length;
    const latestActive = activeSessions.sort((a, b) => b.startedAt - a.startedAt)[0] ?? null;
    return { packageCount, activeSession: latestActive };
  }, [hideDemoPackages]);

  const sectionTitle = getSectionTitle(location.pathname);

  const handleOpenActiveExam = async () => {
    const active = sidebarMeta?.activeSession;
    if (!active) return;
    const confirmed = await confirmResumeSession(active);
    if (!confirmed) return;
    const state: ResumeExamRouteState = {
      showCountdown: true,
      countdownMode: 'RESUME',
      autoResumeAfterCountdown: true,
    };
    navigate(`/exam/${active.id}`, { state });
  };

  const handleInstall = async () => {
    const res = await triggerInstall();
    if (res === 'dismissed') {
      toast.info(
        'Instalasi dibatalkan',
        'Kamu bisa meng-install CBT Lab kapan saja lewat menu Pengaturan.'
      );
    }
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-[13.5px] font-semibold transition-all ${
      isActive
        ? 'bg-[#3B5BDB]/12 text-brand ring-1 ring-[#3B5BDB]/18 shadow-2xs dark:bg-[#3B5BDB]/18 dark:text-brand-tint dark:ring-[#849DFF]/22'
        : 'text-slate-600 hover:bg-light-elevated/80 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:bg-obs-elevated/70 dark:hover:text-obs-text'
    }`;

  return (
    <div className="workspace-dot-grid min-h-screen text-slate-900 dark:text-obs-text">
      {/* Desktop Floating Glass Sidebar */}
      <aside className="surface-card fixed inset-y-3 left-3 z-30 hidden w-[244px] flex-col rounded-[22px] border border-slate-900/8 bg-white/82 backdrop-blur-xl dark:border-white/8 dark:bg-obs-sidebar/84 lg:flex">
        {/* Borderless Brand Header */}
        <div className="px-3 pt-3.5 pb-1">
          <Link
            to="/"
            title="Lihat halaman depan CBT Lab"
            className="flex items-center gap-3 rounded-[14px] px-2.5 py-2 transition-colors hover:bg-light-elevated/80 dark:hover:bg-obs-elevated/60"
          >
            <BrandLogo className="h-9 w-9 btn-primary-shadow rounded-[11px]" />
            <div className="min-w-0">
              <div className="text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
                CBT Lab
              </div>
              <div className="text-[11px] font-medium text-slate-400 dark:text-obs-text-muted">
                Tryout &amp; Exam Simulator
              </div>
            </div>
          </Link>
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-3.5">
          <div>
            <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400 dark:text-obs-text-muted">
              Utama
            </div>
            <div className="space-y-1">
              <NavLink to="/dashboard" end className={navLinkClass}>
                <LayoutDashboard className="h-[17px] w-[17px] shrink-0" />
                <span>Dashboard</span>
              </NavLink>
              <NavLink to="/exam/setup" className={navLinkClass}>
                <PlayCircle className="h-[17px] w-[17px] shrink-0" />
                <span>Mulai Ujian</span>
              </NavLink>
              {sidebarMeta?.activeSession && (
                <button
                  type="button"
                  onClick={() => void handleOpenActiveExam()}
                  className={`${navLinkClass({ isActive: false })} w-full text-left`}
                >
                  <PenLine className="h-[17px] w-[17px] shrink-0" />
                  <span>Ruang Ujian</span>
                  <span className="ml-auto rounded-full bg-amber-500/15 px-2 py-0.5 text-[10.5px] font-bold text-amber-800 dark:bg-[#F59E0B]/16 dark:text-[#FBBF24]">
                    Aktif
                  </span>
                </button>
              )}
            </div>
          </div>

          <div>
            <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400 dark:text-obs-text-muted">
              Materi &amp; Evaluasi
            </div>
            <div className="space-y-1">
              <NavLink to="/bank-soal" className={navLinkClass}>
                <BookOpen className="h-[17px] w-[17px] shrink-0" />
                <span>Bank Soal</span>
                {(sidebarMeta?.packageCount ?? 0) > 0 && (
                  <span className="tabular-nums-mono ml-auto rounded-full bg-light-elevated px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-obs-elevated dark:text-obs-text-secondary">
                    {sidebarMeta?.packageCount}
                  </span>
                )}
              </NavLink>
              <NavLink to="/history" className={navLinkClass}>
                <History className="h-[17px] w-[17px] shrink-0" />
                <span>Riwayat &amp; Hasil</span>
              </NavLink>
            </div>
          </div>
        </nav>

        {/* Clean Borderless Sidebar Footer */}
        <div className="space-y-2 p-3 pt-1">
          <NavLink to="/settings" className={navLinkClass}>
            <Settings className="h-[17px] w-[17px] shrink-0" />
            <span>Pengaturan</span>
          </NavLink>
          <div className="flex items-center justify-between rounded-[11px] bg-light-elevated/75 px-3 py-2 text-[11px] font-medium text-slate-500 dark:bg-obs-elevated/60 dark:text-obs-text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-obs-accent" />
              Penyimpanan Lokal
            </span>
            <Link
              to="/"
              className="font-semibold text-brand hover:underline dark:text-brand-tint"
            >
              Info
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-h-screen min-w-0 flex-col overflow-x-clip lg:pl-[268px]">
        {/* Borderless Glass Topbar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between bg-[#F5F7FB]/72 px-4 backdrop-blur-md dark:bg-obs-canvas/65 lg:h-[68px] lg:px-7">
          {/* Mobile Brand */}
          <Link to="/" title="Lihat halaman depan CBT Lab" className="flex items-center gap-2.5 lg:hidden">
            <BrandLogo className="h-8 w-8 btn-primary-shadow rounded-[9px]" />
            <span className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
              CBT Lab
            </span>
          </Link>

          {/* Desktop Floating Breadcrumb Pill */}
          <div className="hidden items-center gap-2 rounded-full border border-slate-900/8 bg-white/75 px-3.5 py-1.5 text-[12.5px] font-semibold text-slate-500 shadow-2xs backdrop-blur-md dark:border-white/8 dark:bg-obs-card/75 dark:text-obs-text-secondary dark:shadow-none lg:flex">
            <Link to="/" className="transition-colors hover:text-brand dark:hover:text-obs-text">
              CBT Lab
            </Link>
            <span className="text-slate-300 dark:text-obs-text-muted">/</span>
            <span className="text-slate-900 dark:text-obs-text">{sectionTitle}</span>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Contextual Offline Indicator — ONLY shown when offline */}
            {!isOnline && (
              <span
                title="Koneksi internet terputus. Ujian tetap berjalan normal dari penyimpanan lokal."
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/12 px-2.5 py-1 text-[11.5px] font-bold text-amber-800 dark:border-[#F59E0B]/32 dark:bg-[#F59E0B]/14 dark:text-[#FBBF24]"
              >
                <WifiOff className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">Mode Offline — Tersimpan Lokal</span>
                <span className="sm:hidden">Offline</span>
              </span>
            )}

            {installPrompt && (
              <Button
                size="sm"
                variant="secondary"
                icon={<Download className="h-3.5 w-3.5" />}
                onClick={handleInstall}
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
              className="flex h-[38px] w-[38px] items-center justify-center rounded-[11px] border border-slate-900/10 bg-white text-slate-600 shadow-xs transition-colors hover:bg-light-elevated hover:text-slate-900 dark:border-white/10 dark:bg-obs-card dark:text-obs-text-secondary dark:shadow-none dark:hover:bg-obs-elevated dark:hover:text-obs-text"
            >
              {theme === 'dark' ? <Sun className="h-[17px] w-[17px]" /> : <Moon className="h-[17px] w-[17px]" />}
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-7 lg:py-7 lg:pb-12">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-900/8 bg-white/95 backdrop-blur-md dark:border-white/8 dark:bg-obs-sidebar/95 lg:hidden">
        <div className="grid grid-cols-5">
          {MOBILE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition-colors ${
                    isActive
                      ? 'text-brand dark:text-brand-tint'
                      : 'text-slate-500 hover:text-slate-900 dark:text-obs-text-muted dark:hover:text-obs-text'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
