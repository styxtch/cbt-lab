import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowRight,
  ArrowUpDown,
  BookOpen,
  Brain,
  Clock,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  Layers,
  Monitor,
  PlayCircle,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  CPNS_2026_PRESETS,
  getCpnsPresetById,
  type CpnsFormationPresetId,
} from '../../constants/cpns2026';
import { detectExamDomain, type ExamDomain } from '../../constants/examCatalog';
import { db } from '../../db/database';
import type { ExamRunnerUiMode } from '../../db/types';
import { useAnimatedPresence } from '../../hooks/useAnimatedPresence';
import { useIsMobile } from '../../hooks/useIsMobile';
import { createExamSession } from '../../services/examEngine';
import { usePreferencesStore } from '../../stores/usePreferencesStore';
import { toast } from '../../stores/useToastStore';
import { confirmResumeSession, type ResumeExamRouteState } from '../../utils/confirmResumeSession';
import { formatCountdown } from '../../utils/formatTime';
import {
  isDemoPackage,
  PACKAGE_SORT_OPTIONS,
  sortPackages,
  type PackageSortOption,
} from '../../utils/sortPackages';
import { AlertBanner } from '../../components/ui/AlertBanner';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import { Select } from '../../components/ui/Select';
import { Switch } from '../../components/ui/Switch';
import { ExamSetupMobileLobby } from './ExamSetupMobileLobby';

const LOBBY_PAGE_SIZE = 6;
const PARTICIPANT_NAME_STORAGE_KEY = 'cbt-bkn-participant-name';

function readStoredParticipantName(): string {
  try {
    return window.localStorage.getItem(PARTICIPANT_NAME_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

const DOMAIN_VISUAL: Record<
  ExamDomain,
  { icon: typeof BookOpen; iconBg: string; topAccent: string }
> = {
  CPNS_SKD: {
    icon: ShieldCheck,
    iconBg: 'bg-[#3B5BDB]/12 text-brand dark:bg-[#3B5BDB]/18 dark:text-brand-tint',
    topAccent: 'bg-brand',
  },
  CPNS_SKB: {
    icon: ShieldCheck,
    iconBg: 'bg-sky-500/12 text-sky-600 dark:bg-sky-400/16 dark:text-sky-300',
    topAccent: 'bg-sky-500',
  },
  UTBK: {
    icon: GraduationCap,
    iconBg: 'bg-violet-500/12 text-violet-600 dark:bg-violet-400/16 dark:text-violet-300',
    topAccent: 'bg-violet-500',
  },
  TES_IQ: {
    icon: Brain,
    iconBg: 'bg-emerald-500/12 text-emerald-600 dark:bg-[#10B981]/16 dark:text-obs-accent-tint',
    topAccent: 'bg-emerald-500',
  },
  OTHER: {
    icon: BookOpen,
    iconBg: 'bg-[#3B5BDB]/10 text-brand dark:bg-[#3B5BDB]/16 dark:text-brand-tint',
    topAccent: 'bg-brand',
  },
};

export function ExamSetupPage() {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [searchParams] = useSearchParams();
  const preselectedPkgId = searchParams.get('packageId');
  const autoOpenedPreselectRef = useRef(false);

  const [tab, setTab] = useState<'PACKAGE' | 'CUSTOM'>('PACKAGE');
  const [selectedPkgId, setSelectedPkgId] = useState<string>(preselectedPkgId ?? '');
  const [configOpen, setConfigOpen] = useState<boolean>(false);
  const [pkgDuration, setPkgDuration] = useState<number>(30);
  const [shuffleQuestions, setShuffleQuestions] = useState<boolean>(false);
  const [shuffleOptions, setShuffleOptions] = useState<boolean>(false);
  const [allowPause, setAllowPause] = useState<boolean>(false);
  const [formationPresetId, setFormationPresetId] =
    useState<CpnsFormationPresetId>('PACKAGE_DEFAULT');
  const [skbBonusEnabled, setSkbBonusEnabled] = useState<boolean>(false);
  const [runnerUiMode, setRunnerUiMode] = useState<ExamRunnerUiMode>('MODERN');
  const [participantName, setParticipantName] = useState<string>(() => readStoredParticipantName());

  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [customTitle, setCustomTitle] = useState<string>('');
  const [customDuration, setCustomDuration] = useState<number>(20);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});
  const [starting, setStarting] = useState(false);

  const [pkgSearch, setPkgSearch] = useState('');
  const [pkgGroupFilter, setPkgGroupFilter] = useState<string>('ALL');
  const [pkgSortBy, setPkgSortBy] = useState<PackageSortOption>('newest');
  const [pkgPage, setPkgPage] = useState<number>(1);
  const hideDemoPackages = usePreferencesStore((s) => s.hideDemoPackages);
  const setHideDemoPackages = usePreferencesStore((s) => s.setHideDemoPackages);

  const data = useLiveQuery(async () => {
    const [groups, categories, packages, questions, inProgress] = await Promise.all([
      db.examGroups.orderBy('createdAt').toArray(),
      db.categories.toArray(),
      db.packages.orderBy('createdAt').reverse().toArray(),
      db.questions.toArray(),
      db.sessions.where('status').equals('IN_PROGRESS').toArray(),
    ]);

    const questionCountByCat = new Map<string, number>();
    for (const q of questions) {
      questionCountByCat.set(q.categoryId, (questionCountByCat.get(q.categoryId) ?? 0) + 1);
    }

    return {
      groups,
      categories,
      packages,
      questionCountByCat,
      activeSession: inProgress.sort((a, b) => b.startedAt - a.startedAt)[0] ?? null,
    };
  }, []);

  useEffect(() => {
    if (!data) return;
    if (preselectedPkgId && !autoOpenedPreselectRef.current) {
      const target = data.packages.find((p) => p.id === preselectedPkgId);
      if (target) {
        autoOpenedPreselectRef.current = true;
        setSelectedPkgId(target.id);
        setPkgDuration(target.defaultDurationMinutes);
        setTab('PACKAGE');
        setConfigOpen(true);
      }
    }
    if (!selectedGroupId && data.groups.length > 0) {
      setSelectedGroupId(data.groups[0].id);
    }
  }, [data, selectedGroupId, preselectedPkgId]);

  const selectedPackage = useMemo(
    () => data?.packages.find((p) => p.id === selectedPkgId) ?? null,
    [data?.packages, selectedPkgId]
  );

  const isPreFlightOpen = configOpen && (tab === 'CUSTOM' || Boolean(selectedPackage));
  const preFlightPresence = useAnimatedPresence(isPreFlightOpen, 300);

  // Body scroll lock & Escape handler when Pre-Flight Modal / Bottom Sheet is mounted
  useEffect(() => {
    if (!preFlightPresence.mounted) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !starting) {
        setConfigOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [preFlightPresence.mounted, starting]);

  const groupNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of data?.groups ?? []) {
      map.set(g.id, g.name);
    }
    return map;
  }, [data?.groups]);

  const demoPackageCount = useMemo(
    () => (data?.packages ?? []).filter((p) => isDemoPackage(p)).length,
    [data?.packages]
  );

  const visibleBasePackages = useMemo(() => {
    const list = data?.packages ?? [];
    return hideDemoPackages ? list.filter((p) => !isDemoPackage(p)) : list;
  }, [data?.packages, hideDemoPackages]);

  const filteredAndSortedPackages = useMemo(() => {
    const q = pkgSearch.trim().toLowerCase();
    const filtered = visibleBasePackages.filter((pkg) => {
      if (pkgGroupFilter !== 'ALL' && pkg.examGroupId !== pkgGroupFilter) {
        return false;
      }
      if (!q) return true;
      const gName = (groupNameById.get(pkg.examGroupId) ?? '').toLowerCase();
      const inTitle = pkg.title.toLowerCase().includes(q);
      const inGroup = gName.includes(q);
      const inDemo = isDemoPackage(pkg) && 'demo'.includes(q);
      const inCats = pkg.categoryRules.some(
        (r) =>
          r.categoryName.toLowerCase().includes(q) || r.categoryCode.toLowerCase().includes(q)
      );
      return inTitle || inGroup || inDemo || inCats;
    });
    return sortPackages(filtered, pkgSortBy);
  }, [visibleBasePackages, pkgSearch, pkgGroupFilter, pkgSortBy, groupNameById]);

  const totalPkgPages = Math.max(1, Math.ceil(filteredAndSortedPackages.length / LOBBY_PAGE_SIZE));
  const safePkgPage = Math.min(pkgPage, totalPkgPages);
  const paginatedPackages = useMemo(
    () =>
      filteredAndSortedPackages.slice(
        (safePkgPage - 1) * LOBBY_PAGE_SIZE,
        safePkgPage * LOBBY_PAGE_SIZE
      ),
    [filteredAndSortedPackages, safePkgPage]
  );

  const activeDomain = useMemo(() => {
    if (!data) return 'OTHER' as const;
    if (tab === 'PACKAGE') {
      const grp = data.groups.find((g) => g.id === selectedPackage?.examGroupId);
      return detectExamDomain(grp?.name, selectedPackage?.title);
    }
    const grp = data.groups.find((g) => g.id === selectedGroupId);
    return detectExamDomain(grp?.name);
  }, [data, tab, selectedPackage, selectedGroupId]);

  const isCpnsDomain = activeDomain === 'CPNS_SKD' || activeDomain === 'CPNS_SKB';

  const availablePresets = useMemo(() => {
    if (activeDomain === 'CPNS_SKD') {
      return CPNS_2026_PRESETS.filter((p) => p.group === 'NONE' || p.group === 'SKD');
    }
    if (activeDomain === 'CPNS_SKB') {
      return CPNS_2026_PRESETS.filter((p) => p.group === 'NONE' || p.group === 'SKB');
    }
    return [];
  }, [activeDomain]);

  useEffect(() => {
    if (!isCpnsDomain) {
      if (formationPresetId !== 'PACKAGE_DEFAULT') {
        setFormationPresetId('PACKAGE_DEFAULT');
        if (tab === 'PACKAGE' && selectedPackage) {
          setPkgDuration(selectedPackage.defaultDurationMinutes);
        }
      }
      if (skbBonusEnabled) setSkbBonusEnabled(false);
      if (runnerUiMode !== 'MODERN') setRunnerUiMode('MODERN');
      return;
    }

    const stillAllowed = availablePresets.some((p) => p.id === formationPresetId);
    if (!stillAllowed) {
      setFormationPresetId('PACKAGE_DEFAULT');
      setSkbBonusEnabled(false);
      if (tab === 'PACKAGE' && selectedPackage) {
        setPkgDuration(selectedPackage.defaultDurationMinutes);
      }
    }
  }, [
    isCpnsDomain,
    availablePresets,
    formationPresetId,
    skbBonusEnabled,
    runnerUiMode,
    tab,
    selectedPackage,
  ]);

  const activePreset = useMemo(() => getCpnsPresetById(formationPresetId), [formationPresetId]);

  const handleSelectPackage = (pkgId: string) => {
    setSelectedPkgId(pkgId);
    const pkg = data?.packages.find((p) => p.id === pkgId);
    if (pkg) {
      const grp = data?.groups.find((g) => g.id === pkg.examGroupId);
      const nextDomain = detectExamDomain(grp?.name, pkg.title);
      const nextIsCpns = nextDomain === 'CPNS_SKD' || nextDomain === 'CPNS_SKB';
      if (!nextIsCpns || formationPresetId === 'PACKAGE_DEFAULT') {
        setPkgDuration(pkg.defaultDurationMinutes);
      }
    }
    setConfigOpen(true);
  };

  const handleChangePreset = (nextId: CpnsFormationPresetId) => {
    setFormationPresetId(nextId);
    const preset = getCpnsPresetById(nextId);
    if (!preset.supportsSkbBonus) {
      setSkbBonusEnabled(false);
    }
    if (preset.durationMinutes !== null) {
      if (tab === 'PACKAGE') setPkgDuration(preset.durationMinutes);
      else setCustomDuration(preset.durationMinutes);
    } else if (tab === 'PACKAGE' && selectedPackage) {
      setPkgDuration(selectedPackage.defaultDurationMinutes);
    }
  };

  const customCategories = useMemo(() => {
    if (!data || !selectedGroupId) return [];
    return data.categories
      .filter((c) => c.examGroupId === selectedGroupId && (data.questionCountByCat.get(c.id) ?? 0) > 0)
      .map((c) => ({
        ...c,
        available: data.questionCountByCat.get(c.id) ?? 0,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [data, selectedGroupId]);

  const totalCustomQuestions = useMemo(
    () =>
      customCategories.reduce((sum, cat) => sum + Math.min(cat.available, categoryCounts[cat.id] ?? 0), 0),
    [customCategories, categoryCounts]
  );

  const toggleCategory = (catId: string, available: number) => {
    setCategoryCounts((prev) => {
      const current = prev[catId] ?? 0;
      return {
        ...prev,
        [catId]: current > 0 ? 0 : available,
      };
    });
  };

  const selectAllCustom = (checked: boolean) => {
    const next: Record<string, number> = { ...categoryCounts };
    for (const cat of customCategories) {
      next[cat.id] = checked ? cat.available : 0;
    }
    setCategoryCounts(next);
  };

  const handleStart = async () => {
    setStarting(true);
    try {
      const effectiveUiMode: ExamRunnerUiMode = isCpnsDomain ? runnerUiMode : 'MODERN';
      const trimmedParticipant = participantName.trim();
      if (effectiveUiMode === 'BKN_CAT') {
        try {
          if (trimmedParticipant) {
            window.localStorage.setItem(PARTICIPANT_NAME_STORAGE_KEY, trimmedParticipant);
          } else {
            window.localStorage.removeItem(PARTICIPANT_NAME_STORAGE_KEY);
          }
        } catch {
          // ignore storage failure
        }
      }
      const resolvedParticipantName =
        effectiveUiMode === 'BKN_CAT' ? trimmedParticipant || 'Peserta Simulasi' : undefined;

      if (tab === 'PACKAGE') {
        if (!selectedPackage) {
          toast.warning('Pilih paket terlebih dahulu');
          return;
        }
        const session = await createExamSession({
          mode: 'PACKAGE',
          packageId: selectedPackage.id,
          durationMinutes: pkgDuration,
          shuffleQuestions,
          shuffleOptions,
          allowPause,
          runnerUiMode: effectiveUiMode,
          participantName: resolvedParticipantName,
          formationPresetId: isCpnsDomain ? formationPresetId : 'PACKAGE_DEFAULT',
          skbBonusPercent: isCpnsDomain && activePreset.supportsSkbBonus && skbBonusEnabled ? 10 : 0,
        });
        setConfigOpen(false);
        toast.info('Ujian dimulai', `${session.totalQuestions} soal · Semoga lancar!`);
        const startState: ResumeExamRouteState = {
          showCountdown: true,
          countdownMode: 'START',
        };
        navigate(`/exam/${session.id}`, { state: startState });
      } else {
        const selections = customCategories
          .map((cat) => ({
            categoryId: cat.id,
            count: Math.min(cat.available, categoryCounts[cat.id] ?? 0),
          }))
          .filter((s) => s.count > 0);

        if (selections.length === 0) {
          toast.warning(
            'Pilih minimal 1 kategori',
            'Centang kategori dan tentukan jumlah soal yang ingin dilatihkan.'
          );
          return;
        }

        const session = await createExamSession({
          mode: 'CUSTOM',
          examGroupId: selectedGroupId,
          title: customTitle.trim() || undefined,
          categorySelections: selections,
          durationMinutes: customDuration,
          shuffleQuestions,
          shuffleOptions,
          allowPause,
          runnerUiMode: effectiveUiMode,
          participantName: resolvedParticipantName,
          formationPresetId: isCpnsDomain ? formationPresetId : 'PACKAGE_DEFAULT',
          skbBonusPercent: isCpnsDomain && activePreset.supportsSkbBonus && skbBonusEnabled ? 10 : 0,
        });
        setConfigOpen(false);
        toast.info('Latihan custom dimulai', `${session.totalQuestions} soal · Waktu ${customDuration} menit.`);
        const startState: ResumeExamRouteState = {
          showCountdown: true,
          countdownMode: 'START',
        };
        navigate(`/exam/${session.id}`, { state: startState });
      }
    } catch (err) {
      toast.error('Gagal memulai ujian', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setStarting(false);
    }
  };

  if (!data) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-64 animate-pulse rounded-xl bg-slate-200/70 dark:bg-obs-card" />
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-[18px] bg-slate-200/70 dark:bg-obs-card" />
          ))}
        </div>
      </div>
    );
  }

  if (data.packages.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
          Mulai Ujian
        </h1>
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="Belum ada soal untuk dilatihkan"
          description="Muat paket demo (CPNS SKD/SKB, UTBK-SNBT & Tes IQ) atau unggah file soal Excel/CSV/JSON terlebih dahulu di Bank Soal."
          action={<Button onClick={() => navigate('/bank-soal')}>Buka Bank Soal</Button>}
        />
      </div>
    );
  }

  const summaryQuestionCount =
    tab === 'PACKAGE'
      ? selectedPackage?.categoryRules.reduce((s, r) => s + r.questionCount, 0) ?? 0
      : totalCustomQuestions;
  const summaryDuration = tab === 'PACKAGE' ? pkgDuration : customDuration;
  const modalTitle =
    tab === 'PACKAGE'
      ? selectedPackage?.title ?? 'Pilih Paket'
      : customTitle.trim() || 'Latihan Custom';

  return (
    <div className={isMobile ? 'space-y-3.5' : 'space-y-5'}>
      {/* Header & Mode Switcher */}
      {isMobile ? (
        <div className="space-y-3">
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
              Mulai Ujian
            </h1>
            <p className="text-xs text-slate-500 dark:text-obs-text-secondary">
              Pilih paket tryout atau racik latihan custom
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-900/8 bg-light-elevated p-1 dark:border-white/8 dark:bg-obs-elevated">
            <button
              type="button"
              onClick={() => {
                setTab('PACKAGE');
                setConfigOpen(false);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
                tab === 'PACKAGE'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-obs-card dark:text-obs-text'
                  : 'text-slate-500 dark:text-obs-text-secondary'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Paket Tryout
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('CUSTOM');
                setConfigOpen(false);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
                tab === 'CUSTOM'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-obs-card dark:text-obs-text'
                  : 'text-slate-500 dark:text-obs-text-secondary'
              }`}
            >
              <Sliders className="h-3.5 w-3.5" />
              Latihan Custom
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
              Lobby Persiapan Ujian
            </h1>
            <p className="mt-1 text-[13.5px] text-slate-600 dark:text-obs-text-secondary">
              Pilih paket tryout untuk mengatur waktu &amp; opsi simulasi, atau racik latihan custom.
            </p>
          </div>

          <div className="inline-flex shrink-0 self-start rounded-[11px] border border-slate-900/6 bg-light-elevated p-[3px] dark:border-white/6 dark:bg-obs-elevated">
            <button
              type="button"
              onClick={() => {
                setTab('PACKAGE');
                setConfigOpen(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-all ${
                tab === 'PACKAGE'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-obs-card dark:text-obs-text'
                  : 'text-slate-500 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:text-obs-text'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Paket Tryout
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('CUSTOM');
                setConfigOpen(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-all ${
                tab === 'CUSTOM'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-obs-card dark:text-obs-text'
                  : 'text-slate-500 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:text-obs-text'
              }`}
            >
              <Sliders className="h-3.5 w-3.5" />
              Latihan Custom
            </button>
          </div>
        </div>
      )}

      {/* Active Session Alert */}
      {data.activeSession &&
        (isMobile ? (
          <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-slate-900 dark:text-obs-text">
                Sesi aktif: {data.activeSession.title}
              </div>
              <div className="tabular-nums-mono text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                Sisa {formatCountdown(data.activeSession.remainingSeconds)}
              </div>
            </div>
            <Button
              size="sm"
              variant="warning"
              className="shrink-0"
              onClick={async () => {
                const active = data.activeSession;
                if (!active) return;
                const ok = await confirmResumeSession(active);
                if (!ok) return;
                const resumeState: ResumeExamRouteState = {
                  showCountdown: true,
                  countdownMode: 'RESUME',
                  autoResumeAfterCountdown: true,
                };
                navigate(`/exam/${active.id}`, { state: resumeState });
              }}
            >
              Lanjut
            </Button>
          </div>
        ) : (
          <AlertBanner
            variant="warning"
            title={`Kamu masih punya sesi aktif: ${data.activeSession.title}`}
            description={`Sisa waktu ${formatCountdown(data.activeSession.remainingSeconds)}. Kamu bisa melanjutkannya atau tetap memulai sesi baru.`}
            action={
              <Button
                size="sm"
                variant="secondary"
                icon={<ArrowRight className="h-3.5 w-3.5" />}
                onClick={async () => {
                  const active = data.activeSession;
                  if (!active) return;
                  const ok = await confirmResumeSession(active);
                  if (!ok) return;
                  const resumeState: ResumeExamRouteState = {
                    showCountdown: true,
                    countdownMode: 'RESUME',
                    autoResumeAfterCountdown: true,
                  };
                  navigate(`/exam/${active.id}`, { state: resumeState });
                }}
              >
                Lanjutkan Sesi
              </Button>
            }
          />
        ))}

      {/* Main View: Package Catalog OR Custom Builder */}
      {tab === 'PACKAGE' ? (
        isMobile ? (
          <ExamSetupMobileLobby
            groups={data.groups}
            groupNameById={groupNameById}
            visibleBasePackages={visibleBasePackages}
            filteredAndSortedPackages={filteredAndSortedPackages}
            paginatedPackages={paginatedPackages}
            demoPackageCount={demoPackageCount}
            selectedPkgId={selectedPkgId}
            configOpen={configOpen}
            pkgSearch={pkgSearch}
            pkgGroupFilter={pkgGroupFilter}
            pkgSortBy={pkgSortBy}
            hideDemoPackages={hideDemoPackages}
            safePkgPage={safePkgPage}
            pageSize={LOBBY_PAGE_SIZE}
            onSearchChange={(val) => {
              setPkgSearch(val);
              setPkgPage(1);
            }}
            onGroupFilterChange={(groupId) => {
              setPkgGroupFilter(groupId);
              setPkgPage(1);
            }}
            onSortChange={(val) => {
              setPkgSortBy(val);
              setPkgPage(1);
            }}
            onToggleHideDemo={() => {
              setHideDemoPackages(!hideDemoPackages);
              setPkgPage(1);
            }}
            onShowDemoPackages={() => {
              setHideDemoPackages(false);
              setPkgPage(1);
            }}
            onResetFilters={() => {
              setPkgSearch('');
              setPkgGroupFilter('ALL');
              setPkgPage(1);
            }}
            onPageChange={setPkgPage}
            onSelectPackage={handleSelectPackage}
            onGoToImport={() => navigate('/bank-soal/import')}
          />
        ) : (
        <div className="space-y-4">
          {/* Search, Group Filter & Sort Toolbar */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-obs-text-muted" />
              <input
                type="text"
                value={pkgSearch}
                onChange={(e) => {
                  setPkgSearch(e.target.value);
                  setPkgPage(1);
                }}
                placeholder="Cari paket, jenis ujian, atau subtes..."
                aria-label="Cari paket tryout"
                className="h-10 w-full rounded-[11px] border border-slate-900/10 bg-white pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 dark:border-white/10 dark:bg-obs-card dark:text-obs-text dark:placeholder:text-obs-text-muted dark:shadow-none dark:focus:border-brand"
              />
              {pkgSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setPkgSearch('');
                    setPkgPage(1);
                  }}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:text-obs-text-muted dark:hover:text-obs-text"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {demoPackageCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setHideDemoPackages(!hideDemoPackages);
                    setPkgPage(1);
                  }}
                  aria-pressed={hideDemoPackages}
                  title={
                    hideDemoPackages
                      ? 'Tampilkan kembali paket demo bawaan'
                      : 'Sembunyikan paket demo bawaan'
                  }
                  className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[11px] border px-3 text-xs font-semibold transition-colors ${
                    hideDemoPackages
                      ? 'border-brand/40 bg-[#3B5BDB]/10 text-brand dark:border-brand/50 dark:bg-[#3B5BDB]/18 dark:text-brand-tint'
                      : 'border-slate-900/10 bg-white text-slate-600 shadow-xs hover:bg-light-elevated hover:text-slate-900 dark:border-white/10 dark:bg-obs-card dark:text-obs-text-secondary dark:shadow-none dark:hover:bg-obs-elevated dark:hover:text-obs-text'
                  }`}
                >
                  {hideDemoPackages ? (
                    <Eye className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>
                    {hideDemoPackages ? `Demo Disembunyikan (${demoPackageCount})` : 'Sembunyikan Demo'}
                  </span>
                </button>
              )}

              {data.groups.length > 1 && (
                <div className="flex-1 sm:w-44 sm:flex-none">
                  <Select
                    value={pkgGroupFilter}
                    onChange={(val) => {
                      setPkgGroupFilter(val);
                      setPkgPage(1);
                    }}
                    ariaLabel="Filter jenis ujian"
                    options={[
                      { value: 'ALL', label: `Semua Jenis (${visibleBasePackages.length})` },
                      ...data.groups.map((g) => ({ value: g.id, label: g.name })),
                    ]}
                  />
                </div>
              )}

              <div className="flex-1 sm:w-44 sm:flex-none">
                <Select
                  value={pkgSortBy}
                  onChange={(val) => {
                    setPkgSortBy(val as PackageSortOption);
                    setPkgPage(1);
                  }}
                  ariaLabel="Urutkan paket"
                  icon={<ArrowUpDown className="h-3.5 w-3.5" />}
                  options={PACKAGE_SORT_OPTIONS.map((opt) => ({
                    value: opt.value,
                    label: opt.label,
                  }))}
                />
              </div>
            </div>
          </div>

          {/* Full-Width Square Package Cards Grid */}
          {filteredAndSortedPackages.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-900/14 bg-white px-5 py-10 text-center dark:border-white/12 dark:bg-obs-card">
              <p className="text-sm font-bold text-slate-800 dark:text-obs-text">
                {visibleBasePackages.length === 0 && hideDemoPackages
                  ? 'Semua paket yang tersedia saat ini adalah paket demo'
                  : 'Tidak ada paket yang cocok'}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-obs-text-muted">
                {visibleBasePackages.length === 0 && hideDemoPackages
                  ? 'Tampilkan kembali paket demo atau impor paket soal buatanmu di Bank Soal.'
                  : 'Coba kata kunci lain atau hapus filter jenis ujian.'}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                {visibleBasePackages.length === 0 && hideDemoPackages ? (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<Eye className="h-3.5 w-3.5" />}
                      onClick={() => {
                        setHideDemoPackages(false);
                        setPkgPage(1);
                      }}
                    >
                      Tampilkan Paket Demo
                    </Button>
                    <Button size="sm" onClick={() => navigate('/bank-soal/import')}>
                      Import Soal
                    </Button>
                  </>
                ) : (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setPkgSearch('');
                      setPkgGroupFilter('ALL');
                      setPkgPage(1);
                    }}
                  >
                    Reset Filter
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {paginatedPackages.map((pkg) => {
                  const totalQ = pkg.categoryRules.reduce((sum, r) => sum + r.questionCount, 0);
                  const groupName = groupNameById.get(pkg.examGroupId) ?? 'Umum';
                  const isDemo = isDemoPackage(pkg);
                  const isActiveTarget = configOpen && pkg.id === selectedPkgId;
                  const domain = detectExamDomain(groupName, pkg.title);
                  const visual = DOMAIN_VISUAL[domain];
                  const DomainIcon = visual.icon;
                  const pgRules = pkg.categoryRules.filter((r) => r.passingGrade !== null);
                  const hasPassingGrade = pgRules.length > 0;
                  const visibleSubtests = pkg.categoryRules.slice(0, 3);
                  const hiddenSubtestCount = Math.max(0, pkg.categoryRules.length - visibleSubtests.length);

                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => handleSelectPackage(pkg.id)}
                      className={`group relative flex min-h-[280px] flex-col justify-between overflow-hidden rounded-[20px] border-[1.5px] p-5 text-left surface-card surface-card-interactive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                        isActiveTarget
                          ? 'border-brand bg-[#3B5BDB]/8 dark:border-brand dark:bg-[#3B5BDB]/14'
                          : 'border-slate-900/8 bg-white hover:border-brand/50 dark:border-white/8 dark:bg-obs-card dark:hover:border-brand/60'
                      }`}
                    >
                      {/* Subtle Top Accent Bar + Blueprint Motif */}
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-x-0 top-0 h-[3px] opacity-80 transition-opacity group-hover:opacity-100 ${visual.topAccent}`}
                      />
                      <div
                        aria-hidden="true"
                        className="card-motif-blueprint pointer-events-none absolute inset-0"
                      />

                      <div className="relative z-10 w-full space-y-3.5 pt-0.5">
                        {/* Top Row: Domain Icon + Badges */}
                        <div className="flex items-start justify-between gap-2">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${visual.iconBg}`}
                          >
                            <DomainIcon className="h-5 w-5" />
                          </div>
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            <Badge variant="primary">{groupName}</Badge>
                            {isDemo && <Badge variant="warning">DEMO</Badge>}
                          </div>
                        </div>

                        {/* Title */}
                        <div className="line-clamp-2 min-h-[44px] text-[15.5px] font-extrabold leading-snug tracking-tight text-slate-900 transition-colors group-hover:text-brand dark:text-obs-text dark:group-hover:text-brand-tint">
                          {pkg.title}
                        </div>

                        {/* 2-Column Compact Metrics: Jumlah Soal & Waktu */}
                        <div className="grid grid-cols-2 gap-2">
                          <div className="rounded-xl bg-light-elevated px-3 py-2 dark:bg-obs-elevated">
                            <div className="flex items-center gap-1 text-[10.5px] font-semibold text-slate-400 dark:text-obs-text-muted">
                              <FileText className="h-3 w-3" />
                              <span>Jumlah Soal</span>
                            </div>
                            <div className="tabular-nums-mono mt-0.5 text-sm font-extrabold text-slate-900 dark:text-obs-text">
                              {totalQ} Soal
                            </div>
                          </div>

                          <div className="rounded-xl bg-light-elevated px-3 py-2 dark:bg-obs-elevated">
                            <div className="flex items-center gap-1 text-[10.5px] font-semibold text-slate-400 dark:text-obs-text-muted">
                              <Clock className="h-3 w-3" />
                              <span>Durasi</span>
                            </div>
                            <div className="tabular-nums-mono mt-0.5 text-sm font-extrabold text-slate-900 dark:text-obs-text">
                              {pkg.defaultDurationMinutes} Menit
                            </div>
                          </div>
                        </div>

                        {/* Passing Grade Block (if present) OR Compact Subtest Chips */}
                        {hasPassingGrade ? (
                          <div className="rounded-xl border border-emerald-500/22 bg-emerald-500/7 px-3 py-2 dark:border-[#10B981]/24 dark:bg-[#10B981]/10">
                            <div className="flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-emerald-700 dark:text-obs-accent-tint">
                              <ShieldCheck className="h-3 w-3 shrink-0" />
                              <span>Passing Grade</span>
                            </div>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {pgRules.map((rule) => (
                                <span
                                  key={rule.categoryId}
                                  className="tabular-nums-mono inline-flex items-center gap-1 rounded-md bg-white/80 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-obs-card/90 dark:text-obs-text"
                                >
                                  <span className="text-slate-500 dark:text-obs-text-secondary">
                                    {rule.categoryCode}
                                  </span>
                                  <strong className="text-emerald-700 dark:text-obs-accent-tint">
                                    {rule.passingGrade}
                                  </strong>
                                </span>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {visibleSubtests.map((rule) => (
                              <span
                                key={rule.categoryId}
                                className="rounded-lg border border-slate-900/6 bg-light-elevated px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-white/6 dark:bg-obs-elevated dark:text-obs-text-secondary"
                              >
                                {rule.categoryName}:{' '}
                                <strong className="tabular-nums-mono font-bold text-slate-800 dark:text-obs-text">
                                  {rule.questionCount}
                                </strong>
                              </span>
                            ))}
                            {hiddenSubtestCount > 0 && (
                              <span className="rounded-lg bg-light-elevated px-2 py-0.5 text-[11px] font-semibold text-slate-500 dark:bg-obs-elevated dark:text-obs-text-muted">
                                +{hiddenSubtestCount} lainnya
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Footer Action */}
                      <div className="relative z-10 mt-4 flex w-full items-center justify-between border-t border-slate-900/6 pt-3 text-xs font-bold text-brand dark:border-white/6 dark:text-brand-tint">
                        <span>Pilih &amp; Atur Ujian</span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </div>
                    </button>
                  );
                })}
              </div>

              <Pagination
                currentPage={safePkgPage}
                totalItems={filteredAndSortedPackages.length}
                pageSize={LOBBY_PAGE_SIZE}
                onPageChange={setPkgPage}
                itemLabel="paket"
              />
            </>
          )}
        </div>
        )
      ) : (
        <Card className="relative mx-auto max-w-3xl overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-brand/55"
          />
          <div
            aria-hidden="true"
            className="card-motif-blueprint-wide pointer-events-none absolute inset-0"
          />
          <CardHeader className="relative z-10">
            <h2 className="text-sm font-bold text-slate-900 dark:text-obs-text">
              Pilih Jenis Ujian &amp; Kategori Soal
            </h2>
          </CardHeader>
          <CardContent className="relative z-10 space-y-5">
            <div className="flex flex-wrap gap-2">
              {data.groups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedGroupId(g.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    selectedGroupId === g.id
                      ? 'bg-brand text-white'
                      : 'border border-slate-900/10 bg-white text-slate-600 hover:bg-light-elevated dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover'
                  }`}
                >
                  {g.name}
                </button>
              ))}
            </div>

            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600 dark:text-obs-text-secondary">
                  Centang kategori &amp; atur jumlah soal
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => selectAllCustom(true)}
                    className="text-xs font-semibold text-brand hover:underline dark:text-brand-tint"
                  >
                    Pilih Semua
                  </button>
                  <span className="text-slate-300 dark:text-obs-border">|</span>
                  <button
                    type="button"
                    onClick={() => selectAllCustom(false)}
                    className="text-xs font-medium text-slate-500 hover:underline dark:text-obs-text-muted"
                  >
                    Reset
                  </button>
                </div>
              </div>

              {customCategories.length === 0 ? (
                <p className="rounded-xl bg-light-elevated p-4 text-xs text-slate-500 dark:bg-obs-elevated dark:text-obs-text-muted">
                  Belum ada soal pada jenis ujian ini.
                </p>
              ) : (
                <div className="space-y-2">
                  {customCategories.map((cat) => {
                    const count = Math.min(cat.available, categoryCounts[cat.id] ?? 0);
                    const checked = count > 0;
                    return (
                      <div
                        key={cat.id}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition-colors ${
                          checked
                            ? 'border-brand/40 bg-[#3B5BDB]/8 dark:border-brand/50 dark:bg-[#3B5BDB]/14'
                            : 'border-slate-900/8 bg-white dark:border-white/8 dark:bg-obs-elevated'
                        }`}
                      >
                        <label className="flex flex-1 cursor-pointer items-center gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCategory(cat.id, cat.available)}
                            className="h-4 w-4 rounded border-slate-300 accent-[#3B5BDB]"
                          />
                          <div>
                            <div className="text-sm font-semibold text-slate-900 dark:text-obs-text">
                              {cat.name}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-obs-text-secondary">
                              Tersedia {cat.available} soal ·{' '}
                              {cat.defaultScoringType === 'WEIGHTED_OPTION'
                                ? 'Bobot 1–5'
                                : `+${cat.defaultCorrectScore}/${cat.defaultWrongScore}`}
                            </div>
                          </div>
                        </label>

                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={0}
                            max={cat.available}
                            value={count}
                            onChange={(e) => {
                              const nextVal = Math.max(
                                0,
                                Math.min(cat.available, Number(e.target.value) || 0)
                              );
                              setCategoryCounts((prev) => ({ ...prev, [cat.id]: nextVal }));
                            }}
                            className="tabular-nums-mono h-8 w-16 rounded-lg border border-slate-900/10 bg-white px-2 text-center text-xs font-bold focus:border-brand focus:outline-none dark:border-white/10 dark:bg-obs-card dark:text-obs-text dark:focus:border-brand"
                          />
                          <span className="text-xs text-slate-400 dark:text-obs-text-muted">
                            / {cat.available}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-obs-text-secondary">
                Nama Sesi Latihan (Opsional)
              </label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Contoh: Drill TIU & TKP Malam Ini"
                className="h-10 w-full rounded-[11px] border border-slate-900/10 bg-white px-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text dark:placeholder:text-obs-text-muted dark:focus:border-brand"
              />
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-900/6 pt-4 dark:border-white/6 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs text-slate-500 dark:text-obs-text-secondary">
                Total soal terpilih:{' '}
                <strong className="tabular-nums-mono text-sm font-extrabold text-slate-900 dark:text-obs-text">
                  {totalCustomQuestions} soal
                </strong>
              </div>
              <Button
                size="lg"
                disabled={totalCustomQuestions === 0}
                icon={<ArrowRight className="h-4 w-4" />}
                onClick={() => setConfigOpen(true)}
              >
                Lanjut Atur &amp; Mulai
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pre-Flight Config Modal (Desktop) / Animated Bottom Sheet (Mobile) */}
      {preFlightPresence.mounted && (tab === 'CUSTOM' || selectedPackage) && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="preflight-modal-title"
        >
          {/* Animated Backdrop */}
          <div
            className={`sheet-backdrop-transition fixed inset-0 bg-slate-950/50 backdrop-blur-xs dark:bg-black/70 ${
              preFlightPresence.visible ? 'opacity-100' : 'opacity-0'
            }`}
            onClick={() => {
              if (!starting) setConfigOpen(false);
            }}
          />

          {/* Modal / Bottom Sheet Container (Slide-up/down on mobile, scale-fade on desktop) */}
          <div
            className={`sheet-panel-transition obs-overlay-shadow relative z-10 flex max-h-[88vh] w-full flex-col overflow-hidden rounded-t-[24px] border-t border-slate-900/10 bg-white shadow-2xl dark:border-white/12 dark:bg-obs-card sm:max-w-lg sm:rounded-[22px] sm:border ${
              preFlightPresence.visible
                ? 'translate-y-0 opacity-100 sm:scale-100'
                : 'translate-y-full opacity-100 sm:translate-y-3 sm:scale-[0.97] sm:opacity-0'
            }`}
          >
            {/* Mobile Drag Handle */}
            <div className="flex justify-center pt-2.5 sm:hidden">
              <div className="h-1 w-10 rounded-full bg-slate-300 dark:bg-white/20" />
            </div>

            {/* Sticky Modal Header */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-900/6 px-5 py-4 dark:border-white/6 sm:px-6">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-slate-400 dark:text-obs-text-muted">
                    Pre-Flight Ringkasan
                  </span>
                  <Badge variant="success">Siap Mulai</Badge>
                </div>
                <h2
                  id="preflight-modal-title"
                  className="mt-1.5 text-[17px] font-extrabold leading-snug tracking-tight text-slate-900 dark:text-obs-text"
                >
                  {modalTitle}
                </h2>
              </div>

              <button
                type="button"
                disabled={starting}
                onClick={() => setConfigOpen(false)}
                aria-label="Tutup pengaturan"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-light-elevated hover:text-slate-700 disabled:opacity-40 dark:text-obs-text-muted dark:hover:bg-obs-elevated dark:hover:text-obs-text"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
              {/* 2 Summary Metric Tiles */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-light-elevated p-3 dark:bg-obs-elevated">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-obs-text-secondary">
                    Jumlah Soal
                  </div>
                  <div className="tabular-nums-mono mt-0.5 text-xl font-extrabold text-slate-900 dark:text-obs-text">
                    {summaryQuestionCount}
                  </div>
                </div>
                <div className="rounded-xl bg-light-elevated p-3 dark:bg-obs-elevated">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-obs-text-secondary">
                    Durasi Ujian
                  </div>
                  <div className="tabular-nums-mono mt-0.5 text-xl font-extrabold text-slate-900 dark:text-obs-text">
                    {summaryDuration} mnt
                  </div>
                </div>
              </div>

              {/* Domain-specific Preset / Info */}
              {isCpnsDomain ? (
                <>
                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-obs-text-secondary">
                      <ShieldCheck className="h-3.5 w-3.5 text-brand dark:text-brand-tint" />
                      {activeDomain === 'CPNS_SKB'
                        ? 'Aturan Simulasi CPNS SKB 2026'
                        : 'Jalur / Ambang Batas CPNS SKD 2026'}
                    </label>
                    <Select
                      value={formationPresetId}
                      onChange={(val) => handleChangePreset(val as CpnsFormationPresetId)}
                      surface="elevated"
                      ariaLabel="Jalur atau Ambang Batas CPNS 2026"
                      options={availablePresets.map((preset) => ({
                        value: preset.id,
                        label: preset.label,
                      }))}
                    />
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-obs-text-muted">
                      {activePreset.summary}
                    </p>
                  </div>

                  {activePreset.supportsSkbBonus && (
                    <div className="rounded-xl border border-[#3B5BDB]/20 bg-[#3B5BDB]/6 p-3 dark:border-[#849DFF]/25 dark:bg-obs-elevated">
                      <Switch
                        checked={skbBonusEnabled}
                        onChange={setSkbBonusEnabled}
                        label="Afirmasi SKB +10% Skor Maks"
                        description="Sesuai KepmenPANRB 674/2026 (KDKMP/KNMP TPK ≥ 120), total dibatasi maks nilai SKB."
                      />
                    </div>
                  )}

                  {/* CPNS Exam Room UI Mode Selector */}
                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-obs-text-secondary">
                      <Monitor className="h-3.5 w-3.5 text-brand dark:text-brand-tint" />
                      Tampilan Ruang Ujian
                    </label>
                    <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Tampilan Ruang Ujian">
                      <button
                        type="button"
                        role="radio"
                        aria-checked={runnerUiMode === 'MODERN'}
                        onClick={() => setRunnerUiMode('MODERN')}
                        className={`flex flex-col items-start rounded-xl border-[1.5px] p-3 text-left transition-all ${
                          runnerUiMode === 'MODERN'
                            ? 'border-brand bg-[#3B5BDB]/8 ring-2 ring-[#3B5BDB]/12 dark:border-brand dark:bg-[#3B5BDB]/16 dark:ring-[#3B5BDB]/20'
                            : 'border-slate-900/10 bg-white hover:border-slate-900/20 dark:border-white/10 dark:bg-obs-elevated dark:hover:border-white/20'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-1.5">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-obs-text">
                            <Sparkles className="h-3.5 w-3.5 text-brand dark:text-brand-tint" />
                            Modern CBT
                          </span>
                          <span
                            className={`h-3.5 w-3.5 shrink-0 rounded-full border-2 ${
                              runnerUiMode === 'MODERN'
                                ? 'border-brand bg-brand shadow-[inset_0_0_0_2px_white]'
                                : 'border-slate-300 dark:border-white/25'
                            }`}
                          />
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-obs-text-muted">
                          Auto-save instan, tanda ragu-ragu &amp; dukung Dark Mode.
                        </p>
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={runnerUiMode === 'BKN_CAT'}
                        onClick={() => setRunnerUiMode('BKN_CAT')}
                        className={`flex flex-col items-start rounded-xl border-[1.5px] p-3 text-left transition-all ${
                          runnerUiMode === 'BKN_CAT'
                            ? 'border-brand bg-[#3B5BDB]/8 ring-2 ring-[#3B5BDB]/12 dark:border-brand dark:bg-[#3B5BDB]/16 dark:ring-[#3B5BDB]/20'
                            : 'border-slate-900/10 bg-white hover:border-slate-900/20 dark:border-white/10 dark:bg-obs-elevated dark:hover:border-white/20'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-1.5">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-obs-text">
                            <Monitor className="h-3.5 w-3.5 text-brand dark:text-brand-tint" />
                            Simulasi CAT BKN
                          </span>
                          <span
                            className={`h-3.5 w-3.5 shrink-0 rounded-full border-2 ${
                              runnerUiMode === 'BKN_CAT'
                                ? 'border-brand bg-brand shadow-[inset_0_0_0_2px_white]'
                                : 'border-slate-300 dark:border-white/25'
                            }`}
                          />
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-obs-text-muted">
                          Layout autentik BKN: navigasi kiri, Simpan &amp; Lanjutkan, Light Mode.
                        </p>
                      </button>
                    </div>

                    {runnerUiMode === 'BKN_CAT' && (
                      <div className="mt-2.5 rounded-xl border border-[#3B5BDB]/20 bg-[#3B5BDB]/5 p-3 dark:border-[#849DFF]/20 dark:bg-obs-elevated">
                        <label
                          htmlFor="bkn-participant-name"
                          className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-obs-text-secondary"
                        >
                          <User className="h-3.5 w-3.5 text-brand dark:text-brand-tint" />
                          Nama Peserta (Opsional)
                        </label>
                        <input
                          id="bkn-participant-name"
                          type="text"
                          value={participantName}
                          onChange={(e) => setParticipantName(e.target.value)}
                          placeholder="Peserta Simulasi"
                          maxLength={60}
                          className="h-9 w-full rounded-[10px] border border-slate-900/10 bg-white px-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 dark:border-white/10 dark:bg-obs-card dark:text-obs-text dark:placeholder:text-obs-text-muted dark:focus:border-brand"
                        />
                        <p className="mt-1 text-[10.5px] leading-relaxed text-slate-500 dark:text-obs-text-muted">
                          Ditampilkan pada header &ldquo;Peserta: ...&rdquo; di ruang ujian Simulasi CAT BKN.
                        </p>
                      </div>
                    )}
                  </div>
                </>
              ) : activeDomain === 'UTBK' ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#3B5BDB]/20 bg-[#3B5BDB]/6 p-3 text-xs dark:border-white/10 dark:bg-obs-elevated">
                  <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-brand dark:text-brand-tint" />
                  <div>
                    <div className="font-bold text-slate-900 dark:text-obs-text">
                      Format UTBK-SNBT Terbaru
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600 dark:text-obs-text-muted">
                      Tanpa sistem minus; halaman hasil menampilkan estimasi skor skala 200–1000 &amp; analisis tiap subtes.
                    </p>
                  </div>
                </div>
              ) : activeDomain === 'TES_IQ' ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/8 p-3 text-xs dark:border-[#10B981]/30 dark:bg-obs-elevated">
                  <Brain className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-obs-accent-tint" />
                  <div>
                    <div className="font-bold text-slate-900 dark:text-obs-text">Simulasi Tes IQ</div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600 dark:text-obs-text-muted">
                      Halaman hasil menampilkan estimasi skor IQ simulasi, klasifikasi, serta profil tiap bidang penalaran.
                    </p>
                  </div>
                </div>
              ) : null}

              {/* Duration Input */}
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-obs-text-secondary">
                  <Clock className="h-3.5 w-3.5 text-slate-400 dark:text-obs-text-muted" />
                  Sesuaikan Durasi (Menit)
                </label>
                <input
                  type="number"
                  min={1}
                  max={600}
                  value={tab === 'PACKAGE' ? pkgDuration : customDuration}
                  onChange={(e) => {
                    const v = Math.max(1, Math.min(600, Number(e.target.value) || 1));
                    if (tab === 'PACKAGE') setPkgDuration(v);
                    else setCustomDuration(v);
                  }}
                  className="tabular-nums-mono h-10 w-full rounded-[11px] border border-slate-900/10 bg-white px-3 text-sm font-bold focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text dark:focus:border-brand"
                />
              </div>

              {/* Simulation Switches */}
              <div className="divide-y divide-slate-900/6 border-t border-slate-900/6 pt-1 dark:divide-white/6 dark:border-white/6">
                <div className="py-2.5">
                  <Switch
                    checked={shuffleQuestions}
                    onChange={setShuffleQuestions}
                    label="Acak Urutan Soal"
                    description="Mengacak nomor soal agar tidak menghafal urutan."
                  />
                </div>
                <div className="py-2.5">
                  <Switch
                    checked={shuffleOptions}
                    onChange={setShuffleOptions}
                    label="Acak Pilihan Jawaban"
                    description="Posisi opsi A–E diacak otomatis; kunci tetap akurat."
                  />
                </div>
                <div className="pt-2.5">
                  <Switch
                    checked={allowPause}
                    onChange={setAllowPause}
                    label="Izinkan Pause Timer"
                    description="Aktifkan jika ingin bisa menjeda waktu sementara."
                  />
                </div>
              </div>
            </div>

            {/* Sticky Modal Footer */}
            <div className="flex items-center gap-2.5 border-t border-slate-900/6 bg-white px-5 py-3.5 dark:border-white/6 dark:bg-obs-card sm:px-6 sm:py-4">
              <Button
                variant="secondary"
                size="lg"
                disabled={starting}
                onClick={() => setConfigOpen(false)}
              >
                Ganti Paket
              </Button>
              <Button
                size="lg"
                className="flex-1"
                loading={starting}
                disabled={tab === 'PACKAGE' ? !selectedPackage : totalCustomQuestions === 0}
                icon={<PlayCircle className="h-4 w-4" />}
                onClick={handleStart}
              >
                Mulai Simulasi Sekarang
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
