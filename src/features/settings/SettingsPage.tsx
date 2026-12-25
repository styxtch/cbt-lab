import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  HardDrive,
  Moon,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  clearAllDatabaseData,
  clearOfflinePwaCache,
  getStorageEstimate,
  requestPersistentStorage,
  type StorageEstimateInfo,
} from '../../db/database';
import {
  downloadFullBackup,
  parseBackupText,
  restoreBackupPayload,
  type CbtBackupPayload,
} from '../../services/backupService';
import { confirmDialog } from '../../stores/useConfirmStore';
import {
  usePreferencesStore,
  type QuestionFontSize,
} from '../../stores/usePreferencesStore';
import { usePwaStore } from '../../stores/usePwaStore';
import { toast } from '../../stores/useToastStore';
import { formatBytes, formatDateTimeId } from '../../utils/formatTime';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Switch } from '../../components/ui/Switch';

export function SettingsPage() {
  const fileRef = useRef<HTMLInputElement>(null);

  const theme = usePreferencesStore((s) => s.theme);
  const setTheme = usePreferencesStore((s) => s.setTheme);
  const fontSize = usePreferencesStore((s) => s.fontSize);
  const setFontSize = usePreferencesStore((s) => s.setFontSize);
  const showQuestionTimer = usePreferencesStore((s) => s.showQuestionTimer);
  const setShowQuestionTimer = usePreferencesStore((s) => s.setShowQuestionTimer);
  const hideDemoPackages = usePreferencesStore((s) => s.hideDemoPackages);
  const setHideDemoPackages = usePreferencesStore((s) => s.setHideDemoPackages);

  const isInstalled = usePwaStore((s) => s.isInstalled);
  const installPrompt = usePwaStore((s) => s.installPrompt);
  const triggerInstall = usePwaStore((s) => s.triggerInstall);

  const [storageInfo, setStorageInfo] = useState<StorageEstimateInfo>({
    usage: 0,
    quota: 0,
    persisted: false,
    indexedDbUsage: null,
    cacheUsage: null,
    cachedFileCount: 0,
    counts: { packages: 0, questions: 0, sessions: 0 },
  });
  const [clearingCache, setClearingCache] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [pendingBackup, setPendingBackup] = useState<{
    fileName: string;
    payload: CbtBackupPayload;
  } | null>(null);

  const refreshStorage = async () => {
    const info = await getStorageEstimate();
    setStorageInfo(info);
  };

  useEffect(() => {
    void refreshStorage();
  }, []);

  const handleRequestPersist = async () => {
    const granted = await requestPersistentStorage();
    await refreshStorage();
    if (granted) {
      toast.success('Persistent Storage aktif', 'Browser akan memprioritaskan penyimpanan data CBT Lab.');
    } else {
      toast.info(
        'Izin belum diberikan browser',
        'Install aplikasi sebagai PWA atau tetap rutin ekspor backup JSON.'
      );
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await downloadFullBackup();
      toast.success(
        'Backup berhasil diunduh',
        `${res.fileName} (${res.stats.packages} paket, ${res.stats.questions} soal, ${res.stats.sessions} riwayat).`
      );
    } catch (err) {
      toast.error('Gagal mengekspor backup', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setExporting(false);
    }
  };

  const handleBackupFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const payload = parseBackupText(text);
      setPendingBackup({ fileName: file.name, payload });
      toast.info('File backup valid', 'Pilih mode Gabungkan (Merge) atau Timpa Semua (Replace) di bawah.');
    } catch (err) {
      toast.error('File backup tidak valid', err instanceof Error ? err.message : 'Struktur tidak dikenali.');
    }
  };

  const handleRestore = async (mode: 'MERGE' | 'REPLACE') => {
    if (!pendingBackup) return;

    if (mode === 'REPLACE') {
      const ok = await confirmDialog({
        title: 'Timpa Seluruh Data Saat Ini?',
        description:
          'Mode Replace akan menghapus seluruh Bank Soal dan Riwayat Ujian yang ada di perangkat ini lalu menggantinya dengan isi file backup.',
        variant: 'danger',
        confirmText: 'Ya, Timpa Semua Data',
        cancelText: 'Batal',
        preventBackdropClose: true,
      });
      if (!ok) return;
    }

    setRestoring(true);
    try {
      const stats = await restoreBackupPayload(pendingBackup.payload, mode);
      setPendingBackup(null);
      await refreshStorage();
      toast.success(
        mode === 'MERGE' ? 'Data berhasil digabungkan' : 'Data berhasil dipulihkan',
        `${stats.packages} paket, ${stats.questions} soal, dan ${stats.sessions} riwayat diproses.`
      );
    } catch (err) {
      toast.error('Gagal memulihkan backup', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setRestoring(false);
    }
  };

  const handleClearOfflineCache = async () => {
    const ok = await confirmDialog({
      title: 'Bersihkan Cache Aplikasi Offline (PWA)?',
      description:
        'Aset cache offline (~4 MB) dan Service Worker akan dihapus sementara. Bank soal serta riwayat ujian kamu tetap aman. Saat halaman dibuka kembali dalam keadaan online, cache offline akan diunduh ulang otomatis.',
      variant: 'warning',
      confirmText: 'Ya, Bersihkan Cache',
      cancelText: 'Batal',
    });
    if (!ok) return;

    setClearingCache(true);
    try {
      const res = await clearOfflinePwaCache();
      await refreshStorage();
      toast.success(
        'Cache offline dibersihkan',
        res.cachesDeleted > 0 || res.workersUnregistered > 0
          ? `${res.cachesDeleted} cache & ${res.workersUnregistered} service worker dihapus. Soal & riwayat tetap aman.`
          : 'Tidak ada cache offline aktif yang perlu dihapus.'
      );
    } catch (err) {
      toast.error(
        'Gagal membersihkan cache',
        err instanceof Error ? err.message : 'Terjadi kesalahan.'
      );
    } finally {
      setClearingCache(false);
    }
  };

  const handleResetAll = async () => {
    const ok = await confirmDialog({
      title: 'Reset Semua Data Lokal?',
      description:
        'Seluruh paket soal, kategori, dan riwayat ujian di perangkat ini akan dihapus permanen. Pastikan kamu sudah mengunduh Backup JSON terlebih dahulu.',
      variant: 'danger',
      confirmText: 'Ya, Hapus Semua Data',
      cancelText: 'Batal',
      preventBackdropClose: true,
    });
    if (!ok) return;

    try {
      await clearAllDatabaseData();
      await refreshStorage();
      toast.success('Semua data lokal telah dikosongkan');
    } catch (err) {
      toast.error('Gagal mereset data', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-obs-text">Pengaturan</h1>
        <p className="mt-1 text-[13.5px] text-slate-600 dark:text-obs-text-secondary">
          Atur tampilan, status aplikasi offline (PWA), dan cadangkan data bank soal &amp; riwayat ujianmu.
        </p>
      </div>

      {/* Appearance */}
      <Card className="relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-brand/55" />
        <div aria-hidden="true" className="card-motif-blueprint-wide pointer-events-none absolute inset-0" />
        <CardHeader className="relative z-10">
          <h2 className="text-sm font-bold text-slate-900 dark:text-obs-text">Tampilan &amp; Baca Soal</h2>
        </CardHeader>
        <CardContent className="relative z-10 space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-obs-text">Tema Antarmuka</div>
              <div className="text-xs text-slate-500 dark:text-obs-text-secondary">
                Pilih mode terang atau gelap (Obsidian Glass) sesuai kenyamanan matamu.
              </div>
            </div>
            <div className="inline-flex rounded-[11px] border border-slate-900/8 bg-light-elevated p-[3px] dark:border-white/8 dark:bg-obs-elevated">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                  theme === 'light'
                    ? 'bg-brand text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:text-obs-text'
                }`}
              >
                <Sun className="h-3.5 w-3.5" /> Terang
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                  theme === 'dark'
                    ? 'bg-brand text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:text-obs-text'
                }`}
              >
                <Moon className="h-3.5 w-3.5" /> Gelap
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-900/6 pt-5 sm:flex-row sm:items-center sm:justify-between dark:border-white/6">
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-obs-text">Ukuran Teks Soal Default</div>
              <div className="text-xs text-slate-500 dark:text-obs-text-secondary">
                Berlaku pada Ruang Ujian dan Mode Review Pembahasan.
              </div>
            </div>
            <div className="inline-flex rounded-[11px] border border-slate-900/8 bg-light-elevated p-[3px] dark:border-white/8 dark:bg-obs-elevated">
              {(
                [
                  { id: 'normal', label: 'Normal' },
                  { id: 'large', label: 'Besar' },
                  { id: 'xlarge', label: 'Ekstra' },
                ] as Array<{ id: QuestionFontSize; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFontSize(opt.id)}
                  className={`rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                    fontSize === opt.id
                      ? 'bg-brand text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:text-obs-text'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-5 dark:border-obs-border-subtle">
            <Switch
              checked={showQuestionTimer}
              onChange={(checked) => {
                setShowQuestionTimer(checked);
                toast.info(
                  checked ? 'Timer per soal diaktifkan' : 'Timer per soal disembunyikan',
                  checked
                    ? 'Durasi pengerjaan akan tampil pada setiap soal saat ujian.'
                    : 'Timer per soal disembunyikan saat ujian, namun rata-rata waktu tetap dihitung di hasil.'
                );
              }}
              label="Tampilkan Durasi per Soal saat Ujian"
              description="Menampilkan berapa lama waktu yang dihabiskan pada soal yang sedang dibuka. Rata-rata waktu menjawab tetap dicatat untuk halaman hasil."
            />
          </div>

          <div className="border-t border-slate-100 pt-5 dark:border-obs-border-subtle">
            <Switch
              checked={hideDemoPackages}
              onChange={(checked) => {
                setHideDemoPackages(checked);
                toast.info(
                  checked ? 'Paket demo disembunyikan' : 'Paket demo ditampilkan kembali',
                  checked
                    ? 'Paket demo tidak ditampilkan di Dashboard, Lobby Ujian, dan Bank Soal.'
                    : 'Paket demo tampil kembali di bagian bawah daftar paket buatanmu.'
                );
              }}
              label="Sembunyikan Paket Demo"
              description="Menyembunyikan paket demo bawaan di Dashboard, Lobby Persiapan Ujian, dan Bank Soal tanpa menghapusnya."
            />
          </div>
        </CardContent>
      </Card>

      {/* PWA & Storage */}
      <Card className="relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-blue-500/55 dark:bg-sky-400/55" />
        <div aria-hidden="true" className="card-motif-blueprint-wide pointer-events-none absolute inset-0" />
        <CardHeader className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-blue-600 dark:text-[#60A5FA]" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-obs-text">
              Aplikasi Offline (PWA) & Penyimpanan Lokal
            </h2>
          </div>
          {storageInfo.persisted ? (
            <Badge variant="success">
              <CheckCircle2 className="h-3 w-3" /> Persistent Storage
            </Badge>
          ) : (
            <Badge variant="neutral">Standard Storage</Badge>
          )}
        </CardHeader>
        <CardContent className="relative z-10 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Smartphone className="mt-0.5 h-5 w-5 text-slate-400 dark:text-obs-text-muted" />
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-obs-text">
                  Install CBT Lab sebagai Aplikasi
                </div>
                <div className="text-xs text-slate-500 dark:text-obs-text-secondary">
                  {isInstalled
                    ? 'CBT Lab sudah terpasang sebagai aplikasi di perangkat ini.'
                    : installPrompt
                    ? 'Siap dipasang ke layar utama / desktop untuk akses cepat tanpa browser bar.'
                    : 'Kamu bisa memasang aplikasi melalui menu browser (Add to Home Screen / Install App).'}
                </div>
              </div>
            </div>
            {!isInstalled && installPrompt && (
              <Button
                size="sm"
                icon={<Download className="h-3.5 w-3.5" />}
                onClick={() => void triggerInstall()}
              >
                Install Sekarang
              </Button>
            )}
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-obs-border-subtle">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-obs-text-secondary">
                Total Penyimpanan Situs (Data + Cache Offline)
              </span>
              <span className="tabular-nums-mono font-semibold text-slate-800 dark:text-obs-text">
                {formatBytes(storageInfo.usage)}
                {storageInfo.quota > 0 ? ` / ${formatBytes(storageInfo.quota)}` : ''}
              </span>
            </div>
            <ProgressBar
              value={storageInfo.usage}
              max={Math.max(1, storageInfo.quota)}
              tone="primary"
            />

            {/* Breakdown: IndexedDB Data vs Offline PWA Cache */}
            <div className="grid gap-2.5 pt-1 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 dark:border-obs-border dark:bg-obs-elevated">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-700 dark:text-obs-text-secondary">
                    Data Soal & Riwayat (IndexedDB)
                  </span>
                  <span className="tabular-nums-mono font-semibold text-slate-900 dark:text-obs-text">
                    {storageInfo.indexedDbUsage !== null
                      ? formatBytes(storageInfo.indexedDbUsage)
                      : 'Tersimpan lokal'}
                  </span>
                </div>
                <p className="mt-1 tabular-nums-mono text-[11px] text-slate-500 dark:text-obs-text-muted">
                  {storageInfo.counts.packages} paket · {storageInfo.counts.questions} soal ·{' '}
                  {storageInfo.counts.sessions} riwayat
                </p>
              </div>

              <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 dark:border-obs-border dark:bg-obs-elevated">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-700 dark:text-obs-text-secondary">
                    Cache Aplikasi Offline (PWA)
                  </span>
                  <span className="tabular-nums-mono font-semibold text-slate-900 dark:text-obs-text">
                    {storageInfo.cacheUsage !== null
                      ? formatBytes(storageInfo.cacheUsage)
                      : 'Otomatis oleh browser'}
                  </span>
                </div>
                <p className="mt-1 tabular-nums-mono text-[11px] text-slate-500 dark:text-obs-text-muted">
                  {storageInfo.cachedFileCount > 0
                    ? `${storageInfo.cachedFileCount} file aset tersimpan agar bisa dipakai offline.`
                    : 'Cache offline kosong (akan terisi lagi otomatis saat online).'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {!storageInfo.persisted && (
                <Button size="sm" variant="ghost" onClick={handleRequestPersist}>
                  Aktifkan Perlindungan Persistent Storage
                </Button>
              )}
              <Button
                size="sm"
                variant="secondary"
                loading={clearingCache}
                icon={<RefreshCw className="h-3.5 w-3.5" />}
                onClick={handleClearOfflineCache}
              >
                Bersihkan Cache Offline
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Backup & Restore */}
      <Card className="relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-emerald-500/55 dark:bg-obs-accent/60" />
        <div aria-hidden="true" className="card-motif-blueprint-wide pointer-events-none absolute inset-0" />
        <CardHeader className="relative z-10 flex items-center gap-2">
          <Database className="h-4 w-4 text-emerald-600 dark:text-obs-accent-tint" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-obs-text">
            Backup & Restore Data (JSON)
          </h2>
        </CardHeader>
        <CardContent className="relative z-10 space-y-4">
          <p className="text-xs leading-relaxed text-slate-600 dark:text-obs-text-secondary">
            Karena aplikasi berjalan lokal di browser (tanpa akun cloud), ekspor backup secara berkala agar seluruh bank soal dan riwayat ujianmu aman saat berpindah perangkat atau membersihkan browser.
          </p>

          <div className="flex flex-wrap gap-2.5">
            <Button
              loading={exporting}
              icon={<Download className="h-4 w-4" />}
              onClick={handleExport}
            >
              Export Semua Data (.json)
            </Button>
            <Button
              variant="secondary"
              icon={<Upload className="h-4 w-4" />}
              onClick={() => fileRef.current?.click()}
            >
              Pilih File Backup (.json)
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              onChange={handleBackupFilePick}
              className="hidden"
            />
          </div>

          {pendingBackup && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 dark:border-[#10B981]/35 dark:bg-obs-elevated">
              <div className="text-sm font-semibold text-slate-900 dark:text-obs-text">
                Siap Dipulihkan: {pendingBackup.fileName}
              </div>
              <div className="mt-1 text-xs text-slate-600 dark:text-obs-text-secondary">
                Dibuat {formatDateTimeId(pendingBackup.payload.exportedAt)} ·{' '}
                <strong className="dark:text-obs-text">{pendingBackup.payload.data.packages.length}</strong> paket ·{' '}
                <strong className="dark:text-obs-text">{pendingBackup.payload.data.questions.length}</strong> soal ·{' '}
                <strong className="dark:text-obs-text">{pendingBackup.payload.data.sessions.length}</strong> riwayat.
              </div>
              <div className="mt-3.5 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  loading={restoring}
                  onClick={() => void handleRestore('MERGE')}
                >
                  Gabungkan (Merge)
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  loading={restoring}
                  onClick={() => void handleRestore('REPLACE')}
                >
                  Timpa Semua (Replace)
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setPendingBackup(null)}
                >
                  Batal
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="relative overflow-hidden border-rose-200/80 dark:border-[#EF4444]/35">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-rose-500/65 dark:bg-obs-danger/70" />
        <div aria-hidden="true" className="card-motif-stripes pointer-events-none absolute inset-0" />
        <CardHeader className="relative z-10 flex items-center gap-2 text-rose-700 dark:text-[#FCA5A5]">
          <ShieldAlert className="h-4 w-4" />
          <h2 className="text-sm font-semibold">Zona Bahaya</h2>
        </CardHeader>
        <CardContent className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-obs-text">
              Reset Semua Data Lokal
            </div>
            <div className="text-xs text-slate-500 dark:text-obs-text-secondary">
              Menghapus seluruh bank soal, kategori, dan riwayat ujian dari browser ini secara permanen.
            </div>
          </div>
          <Button
            variant="danger"
            size="sm"
            icon={<Trash2 className="h-4 w-4" />}
            onClick={handleResetAll}
          >
            Reset Semua Data
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
