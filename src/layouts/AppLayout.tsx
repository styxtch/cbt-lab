import { NavLink, Outlet } from 'react-router-dom';
import {
  BookOpen,
  CheckSquare,
  Download,
  History,
  LayoutDashboard,
  Moon,
  PlayCircle,
  Settings,
  Sun,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { usePreferencesStore } from '../stores/usePreferencesStore';
import { usePwaStore } from '../stores/usePwaStore';
import { toast } from '../stores/useToastStore';
import { Button } from '../components/ui/Button';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', shortLabel: 'Beranda', icon: LayoutDashboard, end: true },
  { to: '/exam/setup', label: 'Mulai Ujian', shortLabel: 'Ujian', icon: PlayCircle, end: false },
  { to: '/bank-soal', label: 'Bank Soal', shortLabel: 'Bank Soal', icon: BookOpen, end: false },
  { to: '/history', label: 'Riwayat', shortLabel: 'Riwayat', icon: History, end: false },
  { to: '/settings', label: 'Pengaturan', shortLabel: 'Setelan', icon: Settings, end: false },
];

export function AppLayout() {
  const theme = usePreferencesStore((s) => s.theme);
  const toggleTheme = usePreferencesStore((s) => s.toggleTheme);
  const isOnline = usePwaStore((s) => s.isOnline);
  const installPrompt = usePwaStore((s) => s.installPrompt);
  const triggerInstall = usePwaStore((s) => s.triggerInstall);

  const handleInstall = async () => {
    const res = await triggerInstall();
    if (res === 'dismissed') {
      toast.info('Instalasi dibatalkan', 'Kamu bisa meng-install CBT Lab kapan saja lewat menu Pengaturan.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-obs-canvas dark:text-obs-text">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-slate-200/80 bg-white dark:border-obs-border-subtle dark:bg-obs-sidebar lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-100 px-5 dark:border-obs-border-subtle">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs dark:bg-obs-accent dark:text-obs-canvas dark:shadow-none">
            <CheckSquare className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-slate-900 dark:text-obs-text">CBT Lab</div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-obs-text-muted">
              Tryout & Exam Simulator
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 dark:bg-[#10B981]/12 dark:text-obs-accent-tint'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:bg-obs-elevated dark:hover:text-obs-text'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-3 dark:border-obs-border-subtle">
          <div className="rounded-lg border border-transparent bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 dark:border-obs-border-subtle dark:bg-obs-card dark:text-obs-text-secondary">
            <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-obs-text">
              {isOnline ? (
                <>
                  <Wifi className="h-3.5 w-3.5 text-emerald-500 dark:text-obs-accent" />
                  <span>Terhubung (Online)</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5 text-amber-500 dark:text-obs-amber" />
                  <span>Mode Offline</span>
                </>
              )}
            </div>
            <p className="mt-0.5 text-[11px] leading-snug opacity-80 dark:text-obs-text-muted dark:opacity-100">
              {isOnline
                ? 'Data tersimpan lokal & tetap bisa dipakai tanpa internet.'
                : 'Koneksi terputus — ujian tetap berjalan normal dari data lokal.'}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-h-screen min-w-0 flex-col overflow-x-clip lg:pl-60">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md dark:border-obs-border-subtle dark:bg-obs-sidebar/90 lg:h-16 lg:px-8">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white dark:bg-obs-accent dark:text-obs-canvas">
              <CheckSquare className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold tracking-tight">CBT Lab</span>
          </div>

          <div className="hidden lg:block" />

          <div className="flex items-center gap-2">
            {/* Show offline alert on all viewports; online indicator only on mobile (desktop sidebar already shows it) */}
            {!isOnline ? (
              <span
                title="Koneksi internet terputus. Ujian tetap berjalan normal dari penyimpanan lokal."
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 dark:border-[#F59E0B]/30 dark:bg-[#F59E0B]/12 dark:text-obs-amber"
              >
                <WifiOff className="h-3 w-3" />
                <span>Mode Offline</span>
              </span>
            ) : (
              <span
                title="Terhubung internet · Data tersimpan lokal & dapat digunakan saat offline"
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:border-[#10B981]/30 dark:bg-[#10B981]/12 dark:text-obs-accent-tint lg:hidden"
              >
                <Wifi className="h-3 w-3" />
                <span className="hidden sm:inline">Online</span>
              </span>
            )}

            {installPrompt && (
              <Button size="sm" variant="secondary" icon={<Download className="h-3.5 w-3.5" />} onClick={handleInstall}>
                <span className="hidden sm:inline">Install App</span>
                <span className="sm:hidden">Install</span>
              </Button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover dark:hover:text-obs-text"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:py-8 lg:pb-10">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/90 bg-white/95 backdrop-blur-md dark:border-obs-border-subtle dark:bg-obs-sidebar/95 lg:hidden">
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                    isActive
                      ? 'text-blue-600 dark:text-obs-accent-tint'
                      : 'text-slate-500 hover:text-slate-900 dark:text-obs-text-muted dark:hover:text-obs-text'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                <span>{item.shortLabel}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
