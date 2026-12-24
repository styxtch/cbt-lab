import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Database,
  LayoutDashboard,
  Loader2,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import { db } from '../../db/database';
import {
  DEMO_PACKAGE_CATALOG,
  seedDemoPackages,
  type DemoPackageKey,
  type DemoSeedSummary,
} from '../../db/demoSeed';
import { toast } from '../../stores/useToastStore';
import { Button } from '../ui/Button';

type ModalPhase = 'select' | 'loading' | 'done';
type StepStatus = 'pending' | 'active' | 'done';

interface DemoSeedModalProps {
  open: boolean;
  onClose: () => void;
  fromLanding?: boolean;
}

const BADGE_TONES: Record<DemoPackageKey, string> = {
  'cpns-skd': 'bg-brand/12 text-brand dark:bg-brand/18 dark:text-brand-tint',
  'cpns-skb': 'bg-sky-500/12 text-sky-700 dark:bg-sky-500/18 dark:text-sky-300',
  'utbk-snbt': 'bg-emerald-500/14 text-emerald-700 dark:bg-obs-accent/18 dark:text-obs-accent-tint',
  'tes-iq': 'bg-violet-500/12 text-violet-700 dark:bg-violet-500/18 dark:text-violet-300',
};

export function DemoSeedModal({ open, onClose, fromLanding = false }: DemoSeedModalProps) {
  const navigate = useNavigate();

  const existingTitles = useLiveQuery(async () => {
    const pkgs = await db.packages.toArray();
    return new Set(pkgs.map((p) => p.title));
  }, []);

  const [phase, setPhase] = useState<ModalPhase>('select');
  const [selectedKeys, setSelectedKeys] = useState<DemoPackageKey[]>([]);
  const [runKeys, setRunKeys] = useState<DemoPackageKey[]>([]);
  const [stepStatus, setStepStatus] = useState<Record<string, StepStatus>>({});
  const [stepCounts, setStepCounts] = useState<Record<string, number>>({});
  const [finalizingStatus, setFinalizingStatus] = useState<StepStatus>('pending');
  const [summary, setSummary] = useState<DemoSeedSummary | null>(null);

  const installedSet = useMemo(() => {
    const installed = new Set<DemoPackageKey>();
    if (!existingTitles) return installed;
    for (const item of DEMO_PACKAGE_CATALOG) {
      if (existingTitles.has(item.title)) {
        installed.add(item.key);
      }
    }
    return installed;
  }, [existingTitles]);

  const availableItems = useMemo(
    () => DEMO_PACKAGE_CATALOG.filter((item) => !installedSet.has(item.key)),
    [installedSet]
  );

  // Initialize selection whenever modal opens
  useEffect(() => {
    if (!open) return;
    setPhase('select');
    setSummary(null);
    setRunKeys([]);
    setStepStatus({});
    setStepCounts({});
    setFinalizingStatus('pending');
  }, [open]);

  // Pre-select all uninstalled demo packages when opening in select phase
  useEffect(() => {
    if (!open || phase !== 'select' || !existingTitles) return;
    const defaultKeys = DEMO_PACKAGE_CATALOG.filter((item) => !existingTitles.has(item.title)).map(
      (item) => item.key
    );
    setSelectedKeys(defaultKeys);
  }, [open, phase, existingTitles]);

  // Escape key closes modal when not actively seeding
  useEffect(() => {
    if (!open || phase === 'loading') return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, phase, onClose]);

  if (!open) return null;

  const allInstalled = existingTitles !== undefined && availableItems.length === 0;
  const allAvailableSelected =
    availableItems.length > 0 && availableItems.every((item) => selectedKeys.includes(item.key));

  const selectedTotalQuestions = DEMO_PACKAGE_CATALOG.filter((item) =>
    selectedKeys.includes(item.key)
  ).reduce((sum, item) => sum + item.questionCount, 0);

  const toggleKey = (key: DemoPackageKey) => {
    if (installedSet.has(key)) return;
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const toggleSelectAll = () => {
    if (allAvailableSelected) {
      setSelectedKeys([]);
    } else {
      setSelectedKeys(availableItems.map((item) => item.key));
    }
  };

  const handleStartSeed = async () => {
    if (selectedKeys.length === 0) return;

    // Preserve catalog display order
    const orderedKeys = DEMO_PACKAGE_CATALOG.filter((item) =>
      selectedKeys.includes(item.key)
    ).map((item) => item.key);

    const initialStatus: Record<string, StepStatus> = {};
    for (const k of orderedKeys) {
      initialStatus[k] = 'pending';
    }

    setRunKeys(orderedKeys);
    setStepStatus(initialStatus);
    setStepCounts({});
    setFinalizingStatus('pending');
    setPhase('loading');

    try {
      const res = await seedDemoPackages({
        selectedKeys: orderedKeys,
        stepDelayMs: 320,
        onStepStart: (key) => {
          setStepStatus((prev) => ({ ...prev, [key]: 'active' }));
        },
        onStepComplete: (key, count) => {
          setStepStatus((prev) => ({ ...prev, [key]: 'done' }));
          setStepCounts((prev) => ({ ...prev, [key]: count }));
        },
        onFinalizing: () => {
          setFinalizingStatus('active');
        },
      });

      setFinalizingStatus('done');
      setSummary(res);
      setPhase('done');

      if (!res.alreadyExists && res.packagesCreated > 0) {
        toast.success(
          'Paket demo siap digunakan',
          `${res.packagesCreated} paket (${res.questionsCreated} soal) tersimpan lokal di perangkatmu.`
        );
      }
    } catch (err) {
      toast.error(
        'Gagal memuat paket demo',
        err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan data.'
      );
      setPhase('select');
    }
  };

  // Compute smooth progress percentage during loading
  const totalSteps = runKeys.length + 1; // packages + finalizing storage
  const completedSteps =
    runKeys.filter((k) => stepStatus[k] === 'done').length + (finalizingStatus === 'done' ? 1 : 0);
  const activePartial =
    runKeys.some((k) => stepStatus[k] === 'active') || finalizingStatus === 'active' ? 0.45 : 0;
  const progressPct =
    phase === 'done'
      ? 100
      : totalSteps > 0
        ? Math.min(98, Math.round(((completedSteps + activePartial) / totalSteps) * 100))
        : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={() => {
        if (phase !== 'loading') onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-seed-modal-title"
    >
      <div
        className="animate-modal-enter surface-card relative w-full max-w-lg overflow-hidden rounded-2xl border border-slate-900/10 bg-white dark:border-white/10 dark:bg-obs-card"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent Strip */}
        <div className="h-1 w-full bg-gradient-to-r from-brand via-sky-500 to-emerald-500" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3 sm:px-6">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                phase === 'done'
                  ? 'bg-emerald-500/14 text-emerald-600 dark:bg-obs-accent/18 dark:text-obs-accent-tint'
                  : 'bg-brand/12 text-brand dark:bg-brand/18 dark:text-brand-tint'
              }`}
            >
              {phase === 'done' ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : phase === 'loading' ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Sparkles className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2
                id="demo-seed-modal-title"
                className="text-base font-extrabold tracking-tight text-slate-900 dark:text-obs-text sm:text-[17px]"
              >
                {phase === 'select' &&
                  (allInstalled ? 'Semua Paket Demo Sudah Tersedia' : 'Pilih Paket Demo')}
                {phase === 'loading' && 'Menyiapkan Paket Demo...'}
                {phase === 'done' && 'Paket Demo Siap Digunakan!'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-obs-text-secondary">
                {phase === 'select' &&
                  (allInstalled
                    ? 'Keempat paket demo sudah tersimpan lokal dan siap kamu kerjakan.'
                    : 'Centang paket latihan yang ingin disimpan ke IndexedDB browsermu.')}
                {phase === 'loading' &&
                  'Menyimpan paket soal, kategori, dan aset figural ke penyimpanan lokal.'}
                {phase === 'done' &&
                  'Seluruh paket terpilih kini tersimpan 100% lokal dan bisa dijalankan offline.'}
              </p>
            </div>
          </div>

          {phase !== 'loading' && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-light-elevated hover:text-slate-700 dark:text-obs-text-muted dark:hover:bg-obs-elevated dark:hover:text-obs-text"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* PHASE 1: SELECT PACKAGES */}
        {phase === 'select' && (
          <div className="px-5 pb-5 sm:px-6 sm:pb-6">
            {!allInstalled && (
              <div className="mb-2.5 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-500 dark:text-obs-text-muted">
                  Tersedia {availableItems.length} dari {DEMO_PACKAGE_CATALOG.length} paket
                </span>
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="font-bold text-brand hover:underline dark:text-brand-tint"
                >
                  {allAvailableSelected ? 'Batalkan Pilihan' : 'Pilih Semua'}
                </button>
              </div>
            )}

            <div className="space-y-2">
              {DEMO_PACKAGE_CATALOG.map((item) => {
                const isInstalled = installedSet.has(item.key);
                const isChecked = isInstalled || selectedKeys.includes(item.key);

                return (
                  <button
                    key={item.key}
                    type="button"
                    disabled={isInstalled}
                    onClick={() => toggleKey(item.key)}
                    className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-all ${
                      isInstalled
                        ? 'cursor-default border-emerald-500/25 bg-emerald-500/6 opacity-85 dark:border-obs-accent/25 dark:bg-obs-accent/8'
                        : isChecked
                          ? 'border-brand/55 bg-brand/7 shadow-2xs dark:border-brand/60 dark:bg-brand/12'
                          : 'border-slate-900/8 bg-light-elevated/45 hover:border-slate-900/18 hover:bg-light-elevated/80 dark:border-white/8 dark:bg-obs-elevated/40 dark:hover:border-white/16 dark:hover:bg-obs-elevated/70'
                    }`}
                  >
                    {/* Checkbox indicator */}
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        isInstalled
                          ? 'border-emerald-600 bg-emerald-600 text-white dark:border-obs-accent dark:bg-obs-accent'
                          : isChecked
                            ? 'border-brand bg-brand text-white'
                            : 'border-slate-300 bg-white dark:border-white/20 dark:bg-obs-card'
                      }`}
                    >
                      {isChecked && <Check className="h-3.5 w-3.5 stroke-[2.8]" />}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold text-slate-900 dark:text-obs-text sm:text-[13.5px]">
                            {item.shortTitle}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${BADGE_TONES[item.key]}`}
                          >
                            {item.badge}
                          </span>
                        </div>
                        {isInstalled ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-obs-accent-tint">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Sudah Ada
                          </span>
                        ) : (
                          <span className="tabular-nums-mono text-[11px] font-semibold text-slate-500 dark:text-obs-text-muted">
                            {item.questionCount} soal · {item.durationMinutes} mnt
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11.5px] leading-snug text-slate-600 dark:text-obs-text-secondary">
                        {item.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Footer Actions */}
            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
              {allInstalled ? (
                <>
                  {fromLanding ? (
                    <Button
                      variant="secondary"
                      icon={<LayoutDashboard className="h-4 w-4" />}
                      onClick={() => {
                        onClose();
                        navigate('/dashboard');
                      }}
                    >
                      Buka Dashboard
                    </Button>
                  ) : (
                    <Button variant="secondary" onClick={onClose}>
                      Tutup
                    </Button>
                  )}
                  <Button
                    variant="primary"
                    icon={<Play className="h-4 w-4" />}
                    onClick={() => {
                      onClose();
                      navigate('/exam/setup');
                    }}
                  >
                    Mulai Ujian
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="ghost" onClick={onClose}>
                    Batal
                  </Button>
                  <Button
                    variant="primary"
                    disabled={selectedKeys.length === 0}
                    icon={<Sparkles className="h-4 w-4" />}
                    onClick={() => void handleStartSeed()}
                  >
                    Muat {selectedKeys.length} Paket ({selectedTotalQuestions} Soal)
                  </Button>
                </>
              )}
            </div>
          </div>
        )}

        {/* PHASE 2: LIVE PROGRESS CHECKLIST */}
        {phase === 'loading' && (
          <div className="px-5 pt-1 pb-6 sm:px-6">
            {/* Progress Bar + Live Percentage */}
            <div className="mb-4 rounded-xl border border-slate-900/8 bg-light-elevated/70 p-3.5 dark:border-white/8 dark:bg-obs-elevated/60">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-obs-text-secondary">
                  Progres Instalasi Lokal
                </span>
                <span className="tabular-nums-mono font-extrabold text-brand dark:text-brand-tint">
                  {progressPct}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/90 dark:bg-obs-card">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand via-sky-500 to-emerald-500 transition-[width] duration-300 ease-out"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Step-by-step Checklist */}
            <div className="space-y-2">
              {runKeys.map((key) => {
                const item = DEMO_PACKAGE_CATALOG.find((c) => c.key === key);
                if (!item) return null;
                const st = stepStatus[key] ?? 'pending';
                const count = stepCounts[key] ?? item.questionCount;

                return (
                  <div
                    key={key}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs transition-all ${
                      st === 'done'
                        ? 'border-emerald-500/25 bg-emerald-500/8 text-slate-900 dark:border-obs-accent/30 dark:bg-obs-accent/10 dark:text-obs-text'
                        : st === 'active'
                          ? 'border-brand/40 bg-brand/8 text-slate-900 dark:border-brand/50 dark:bg-brand/14 dark:text-obs-text'
                          : 'border-slate-900/6 bg-light-elevated/35 text-slate-400 dark:border-white/6 dark:bg-obs-elevated/30 dark:text-obs-text-muted'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {st === 'done' ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-obs-accent-tint" />
                      ) : st === 'active' ? (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand dark:text-brand-tint" />
                      ) : (
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-slate-300 dark:bg-white/15" />
                      )}
                      <span className="truncate font-semibold">
                        {st === 'active' ? `Memuat ${item.shortTitle}...` : item.shortTitle}
                      </span>
                    </div>

                    <span
                      className={`tabular-nums-mono shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        st === 'done'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-obs-accent-tint'
                          : 'text-slate-400 dark:text-obs-text-muted'
                      }`}
                    >
                      {st === 'done' ? `+${count} soal` : `${item.questionCount} soal`}
                    </span>
                  </div>
                );
              })}

              {/* Finalizing IndexedDB Step */}
              <div
                className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs transition-all ${
                  finalizingStatus === 'done'
                    ? 'border-emerald-500/25 bg-emerald-500/8 text-slate-900 dark:border-obs-accent/30 dark:bg-obs-accent/10 dark:text-obs-text'
                    : finalizingStatus === 'active'
                      ? 'border-brand/40 bg-brand/8 text-slate-900 dark:border-brand/50 dark:bg-brand/14 dark:text-obs-text'
                      : 'border-slate-900/6 bg-light-elevated/35 text-slate-400 dark:border-white/6 dark:bg-obs-elevated/30 dark:text-obs-text-muted'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {finalizingStatus === 'done' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-obs-accent-tint" />
                  ) : finalizingStatus === 'active' ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand dark:text-brand-tint" />
                  ) : (
                    <Database className="h-3.5 w-3.5 shrink-0 opacity-60" />
                  )}
                  <span className="font-semibold">Mengamankan penyimpanan offline (IndexedDB)</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PHASE 3: DONE SUMMARY */}
        {phase === 'done' && (
          <div className="px-5 pt-1 pb-5 sm:px-6 sm:pb-6">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/8 p-4 dark:border-obs-accent/30 dark:bg-obs-accent/10">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <div className="tabular-nums-mono text-xl font-extrabold text-emerald-700 dark:text-obs-accent-tint">
                    +{summary?.packagesCreated ?? runKeys.length}
                  </div>
                  <div className="text-[11px] font-medium text-slate-600 dark:text-obs-text-secondary">
                    Paket Baru
                  </div>
                </div>
                <div>
                  <div className="tabular-nums-mono text-xl font-extrabold text-slate-900 dark:text-obs-text">
                    {summary?.questionsCreated ?? selectedTotalQuestions}
                  </div>
                  <div className="text-[11px] font-medium text-slate-600 dark:text-obs-text-secondary">
                    Butir Soal
                  </div>
                </div>
                <div>
                  <div className="tabular-nums-mono text-xl font-extrabold text-brand dark:text-brand-tint">
                    100%
                  </div>
                  <div className="text-[11px] font-medium text-slate-600 dark:text-obs-text-secondary">
                    Siap Offline
                  </div>
                </div>
              </div>

              <div className="mt-3.5 flex flex-wrap justify-center gap-1.5">
                {runKeys.map((key) => {
                  const item = DEMO_PACKAGE_CATALOG.find((c) => c.key === key);
                  if (!item) return null;
                  return (
                    <span
                      key={key}
                      className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-slate-800 shadow-2xs dark:bg-obs-card dark:text-obs-text"
                    >
                      <Check className="h-3 w-3 text-emerald-600 dark:text-obs-accent-tint" />
                      {item.shortTitle}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
              {fromLanding ? (
                <Button
                  variant="secondary"
                  icon={<LayoutDashboard className="h-4 w-4" />}
                  onClick={() => {
                    onClose();
                    navigate('/dashboard');
                  }}
                >
                  Buka Dashboard
                </Button>
              ) : (
                <Button variant="secondary" onClick={onClose}>
                  Tutup
                </Button>
              )}
              <Button
                variant="primary"
                onClick={() => {
                  onClose();
                  navigate('/exam/setup');
                }}
              >
                <span>Langsung Mulai Ujian</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
