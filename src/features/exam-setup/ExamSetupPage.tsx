import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowRight,
  ArrowUpDown,
  BookOpen,
  Brain,
  Check,
  Clock,
  GraduationCap,
  Layers,
  PlayCircle,
  Search,
  ShieldCheck,
  Sliders,
  X,
} from 'lucide-react';
import {
  CPNS_2026_PRESETS,
  getCpnsPresetById,
  type CpnsFormationPresetId,
} from '../../constants/cpns2026';
import { detectExamDomain } from '../../constants/examCatalog';
import { db } from '../../db/database';
import { createExamSession } from '../../services/examEngine';
import { toast } from '../../stores/useToastStore';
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
import { Switch } from '../../components/ui/Switch';

const LOBBY_PAGE_SIZE = 5;

export function ExamSetupPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedPkgId = searchParams.get('packageId');

  const [tab, setTab] = useState<'PACKAGE' | 'CUSTOM'>('PACKAGE');
  const [selectedPkgId, setSelectedPkgId] = useState<string>(preselectedPkgId ?? '');
  const [pkgDuration, setPkgDuration] = useState<number>(30);
  const [shuffleQuestions, setShuffleQuestions] = useState<boolean>(false);
  const [shuffleOptions, setShuffleOptions] = useState<boolean>(false);
  const [allowPause, setAllowPause] = useState<boolean>(false);
  const [formationPresetId, setFormationPresetId] =
    useState<CpnsFormationPresetId>('PACKAGE_DEFAULT');
  const [skbBonusEnabled, setSkbBonusEnabled] = useState<boolean>(false);

  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [customTitle, setCustomTitle] = useState<string>('');
  const [customDuration, setCustomDuration] = useState<number>(20);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});
  const [starting, setStarting] = useState(false);

  const [pkgSearch, setPkgSearch] = useState('');
  const [pkgGroupFilter, setPkgGroupFilter] = useState<string>('ALL');
  const [pkgSortBy, setPkgSortBy] = useState<PackageSortOption>('newest');
  const [pkgPage, setPkgPage] = useState<number>(1);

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
    if (!selectedPkgId && data.packages.length > 0) {
      const target =
        (preselectedPkgId && data.packages.find((p) => p.id === preselectedPkgId)) || data.packages[0];
      setSelectedPkgId(target.id);
      setPkgDuration(target.defaultDurationMinutes);
    }
    if (!selectedGroupId && data.groups.length > 0) {
      setSelectedGroupId(data.groups[0].id);
    }
  }, [data, selectedPkgId, selectedGroupId, preselectedPkgId]);

  const selectedPackage = useMemo(
    () => data?.packages.find((p) => p.id === selectedPkgId) ?? null,
    [data?.packages, selectedPkgId]
  );

  const groupNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of data?.groups ?? []) {
      map.set(g.id, g.name);
    }
    return map;
  }, [data?.groups]);

  const filteredAndSortedPackages = useMemo(() => {
    const list = data?.packages ?? [];
    const q = pkgSearch.trim().toLowerCase();
    const filtered = list.filter((pkg) => {
      if (pkgGroupFilter !== 'ALL' && pkg.examGroupId !== pkgGroupFilter) {
        return false;
      }
      if (!q) return true;
      const gName = (groupNameById.get(pkg.examGroupId) ?? '').toLowerCase();
      const inTitle = pkg.title.toLowerCase().includes(q);
      const inGroup = gName.includes(q);
      const inDemo = isDemoPackage(pkg) && 'demo'.includes(q);
      const inCats = pkg.categoryRules.some(
        (r) => r.categoryName.toLowerCase().includes(q) || r.categoryCode.toLowerCase().includes(q)
      );
      return inTitle || inGroup || inDemo || inCats;
    });
    return sortPackages(filtered, pkgSortBy);
  }, [data?.packages, pkgSearch, pkgGroupFilter, pkgSortBy, groupNameById]);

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

  // Reset preset jika pengguna berpindah ke domain ujian lain (misal CPNS -> UTBK/Tes IQ atau SKD -> SKB)
  useEffect(() => {
    if (!isCpnsDomain) {
      if (formationPresetId !== 'PACKAGE_DEFAULT') {
        setFormationPresetId('PACKAGE_DEFAULT');
        if (tab === 'PACKAGE' && selectedPackage) {
          setPkgDuration(selectedPackage.defaultDurationMinutes);
        }
      }
      if (skbBonusEnabled) setSkbBonusEnabled(false);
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
  }, [isCpnsDomain, availablePresets, formationPresetId, skbBonusEnabled, tab, selectedPackage]);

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
          formationPresetId: isCpnsDomain ? formationPresetId : 'PACKAGE_DEFAULT',
          skbBonusPercent: isCpnsDomain && activePreset.supportsSkbBonus && skbBonusEnabled ? 10 : 0,
        });
        toast.info('Ujian dimulai', `${session.totalQuestions} soal · Semoga lancar!`);
        navigate(`/exam/${session.id}`);
      } else {
        const selections = customCategories
          .map((cat) => ({
            categoryId: cat.id,
            count: Math.min(cat.available, categoryCounts[cat.id] ?? 0),
          }))
          .filter((s) => s.count > 0);

        if (selections.length === 0) {
          toast.warning('Pilih minimal 1 kategori', 'Centang kategori dan tentukan jumlah soal yang ingin dilatihkan.');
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
          formationPresetId: isCpnsDomain ? formationPresetId : 'PACKAGE_DEFAULT',
          skbBonusPercent: isCpnsDomain && activePreset.supportsSkbBonus && skbBonusEnabled ? 10 : 0,
        });
        toast.info('Latihan custom dimulai', `${session.totalQuestions} soal · Waktu ${customDuration} menit.`);
        navigate(`/exam/${session.id}`);
      }
    } catch (err) {
      toast.error('Gagal memulai ujian', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setStarting(false);
    }
  };

  if (!data) {
    return <div className="h-64 animate-pulse rounded-xl bg-slate-200/70 dark:bg-obs-card" />;
  }

  if (data.packages.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-obs-text">Mulai Ujian</h1>
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="Belum ada soal untuk dilatihkan"
          description="Muat paket demo (CPNS SKD/SKB, UTBK-SNBT & Tes IQ) atau unggah file soal Excel/CSV/JSON terlebih dahulu di Bank Soal."
          action={<Button onClick={() => navigate('/bank-soal')}>Buka Bank Soal</Button>}
        />
      </div>
    );
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-3">
      {/* Left Column: Header, Active Banner, Tabs & Package/Custom Selector */}
      <div className="min-w-0 space-y-5 lg:col-span-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-obs-text">Lobby Ujian</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-obs-text-secondary">
            Pilih paket tryout penuh atau racik latihan custom berdasarkan kategori yang ingin kamu fokuskan.
          </p>
        </div>

        {data.activeSession && (
          <AlertBanner
            variant="warning"
            title={`Kamu masih punya sesi aktif: ${data.activeSession.title}`}
            description={`Sisa waktu ${formatCountdown(data.activeSession.remainingSeconds)}. Kamu bisa melanjutkannya atau tetap memulai sesi baru.`}
            action={
              <Button
                size="sm"
                variant="secondary"
                icon={<ArrowRight className="h-3.5 w-3.5" />}
                onClick={() => navigate(`/exam/${data.activeSession!.id}`)}
              >
                Lanjutkan Sesi
              </Button>
            }
          />
        )}

        {/* Segmented Tabs */}
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs dark:border-obs-border dark:bg-obs-card dark:shadow-none">
          <button
            type="button"
            onClick={() => setTab('PACKAGE')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === 'PACKAGE'
                ? 'bg-blue-600 text-white shadow-xs dark:bg-obs-accent dark:text-obs-canvas dark:font-semibold dark:shadow-none'
                : 'text-slate-600 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:text-obs-text'
            }`}
          >
            <Layers className="h-4 w-4" />
            Paket Tryout
          </button>
          <button
            type="button"
            onClick={() => setTab('CUSTOM')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === 'CUSTOM'
                ? 'bg-blue-600 text-white shadow-xs dark:bg-obs-accent dark:text-obs-canvas dark:font-semibold dark:shadow-none'
                : 'text-slate-600 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:text-obs-text'
            }`}
          >
            <Sliders className="h-4 w-4" />
            Latihan Custom
          </button>
        </div>

        <div className="min-w-0 space-y-4">
          {tab === 'PACKAGE' ? (
            <div className="space-y-3">
              {/* Search, Group Filter & Sort Toolbar */}
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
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
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text dark:placeholder:text-obs-text-muted dark:focus:border-obs-accent dark:focus:ring-0"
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

                <div className="flex items-center gap-2">
                  {data.groups.length > 1 && (
                    <select
                      value={pkgGroupFilter}
                      onChange={(e) => {
                        setPkgGroupFilter(e.target.value);
                        setPkgPage(1);
                      }}
                      aria-label="Filter jenis ujian"
                      className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text dark:focus:border-obs-accent"
                    >
                      <option value="ALL">Semua Jenis ({data.packages.length})</option>
                      {data.groups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  )}

                  <div className="relative flex items-center">
                    <ArrowUpDown className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400 dark:text-obs-text-muted" />
                    <select
                      value={pkgSortBy}
                      onChange={(e) => {
                        setPkgSortBy(e.target.value as PackageSortOption);
                        setPkgPage(1);
                      }}
                      aria-label="Urutkan paket"
                      className="h-9 rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text dark:focus:border-obs-accent"
                    >
                      {PACKAGE_SORT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {filteredAndSortedPackages.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-white px-5 py-10 text-center dark:border-obs-border dark:bg-obs-card">
                  <p className="text-sm font-semibold text-slate-800 dark:text-obs-text">
                    Tidak ada paket yang cocok
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-obs-text-muted">
                    Coba kata kunci lain atau hapus filter jenis ujian.
                  </p>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="mt-4"
                    onClick={() => {
                      setPkgSearch('');
                      setPkgGroupFilter('ALL');
                      setPkgPage(1);
                    }}
                  >
                    Reset Filter
                  </Button>
                </div>
              ) : (
                <>
                  {paginatedPackages.map((pkg) => {
                    const selected = pkg.id === selectedPkgId;
                    const totalQ = pkg.categoryRules.reduce((sum, r) => sum + r.questionCount, 0);
                    const groupName = groupNameById.get(pkg.examGroupId) ?? 'Umum';
                    const isDemo = isDemoPackage(pkg);
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => handleSelectPackage(pkg.id)}
                        className={`w-full rounded-xl border p-4 text-left transition-all ${
                          selected
                            ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-600/15 dark:border-obs-accent dark:bg-[#10B981]/8 dark:ring-1 dark:ring-obs-accent/40'
                            : 'border-slate-200 bg-white hover:border-slate-300 dark:border-obs-border dark:bg-obs-card dark:hover:border-obs-hover dark:hover:bg-obs-elevated/60'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge variant="primary">{groupName}</Badge>
                              {isDemo && <Badge variant="warning">DEMO</Badge>}
                              <span className="tabular-nums-mono text-xs text-slate-500 dark:text-obs-text-secondary">
                                {totalQ} soal · {pkg.defaultDurationMinutes} mnt
                              </span>
                            </div>
                            <div className="mt-2 text-base font-semibold text-slate-900 dark:text-obs-text">
                              {pkg.title}
                            </div>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {pkg.categoryRules.map((rule) => (
                                <span
                                  key={rule.categoryId}
                                  className="rounded-md border border-transparent bg-slate-100 px-2 py-0.5 text-xs text-slate-600 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-secondary"
                                >
                                  {rule.categoryName}:{' '}
                                  <strong className="dark:text-obs-text">{rule.questionCount}</strong>
                                  {rule.passingGrade !== null && ` (PG ${rule.passingGrade})`}
                                </span>
                              ))}
                            </div>
                          </div>
                          <div
                            className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                              selected
                                ? 'border-blue-600 bg-blue-600 text-white dark:border-obs-accent dark:bg-obs-accent dark:text-obs-canvas'
                                : 'border-slate-300 dark:border-obs-border dark:bg-obs-elevated'
                            }`}
                          >
                            {selected && <Check className="h-3.5 w-3.5" />}
                          </div>
                        </div>
                      </button>
                    );
                  })}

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
          ) : (
            <Card>
              <CardHeader>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-obs-text">
                  1. Pilih Jenis Ujian & Kategori
                </h2>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex flex-wrap gap-2">
                  {data.groups.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setSelectedGroupId(g.id)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                        selectedGroupId === g.id
                          ? 'bg-blue-600 text-white dark:bg-obs-accent dark:text-obs-canvas dark:font-semibold'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover'
                      }`}
                    >
                      {g.name}
                    </button>
                  ))}
                </div>

                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-600 dark:text-obs-text-secondary">
                      Centang kategori & atur jumlah soal
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => selectAllCustom(true)}
                        className="text-xs font-medium text-blue-600 hover:underline dark:text-obs-accent-tint"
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
                    <p className="rounded-lg bg-slate-50 p-4 text-xs text-slate-500 dark:bg-obs-elevated dark:text-obs-text-muted">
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
                            className={`flex items-center justify-between gap-3 rounded-lg border p-3 transition-colors ${
                              checked
                                ? 'border-blue-300 bg-blue-50/50 dark:border-[#10B981]/40 dark:bg-[#10B981]/8'
                                : 'border-slate-200 bg-white dark:border-obs-border dark:bg-obs-elevated'
                            }`}
                          >
                            <label className="flex flex-1 cursor-pointer items-center gap-3">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleCategory(cat.id, cat.available)}
                                className="h-4 w-4 rounded border-slate-300 accent-blue-600 dark:accent-obs-accent"
                              />
                              <div>
                                <div className="text-sm font-medium text-slate-900 dark:text-obs-text">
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
                                className="tabular-nums-mono h-8 w-16 rounded-lg border border-slate-200 bg-white px-2 text-center text-xs font-semibold focus:border-blue-500 focus:outline-none dark:border-obs-border dark:bg-obs-card dark:text-obs-text dark:focus:border-obs-accent"
                              />
                              <span className="text-xs text-slate-400 dark:text-obs-text-muted">/ {cat.available}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-obs-text-secondary">
                    Nama Sesi Latihan (Opsional)
                  </label>
                  <input
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="Contoh: Drill TIU & TKP Malam Ini"
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text dark:placeholder:text-obs-text-muted dark:focus:border-obs-accent dark:focus:ring-0"
                  />
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Right Column: Config & Launch Card (aligned level with Lobby Ujian header) */}
      <div className="min-w-0">
        <Card className="sticky top-20">
          <CardHeader className="py-3.5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-obs-text">Pengaturan & Ringkasan</h2>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Preset Regulasi CPNS 2026 (Kontekstual: hanya untuk CPNS SKD / SKB) */}
            {isCpnsDomain ? (
              <>
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-obs-text-secondary">
                    <ShieldCheck className="h-3.5 w-3.5 text-blue-600 dark:text-obs-accent-tint" />
                    {activeDomain === 'CPNS_SKB'
                      ? 'Aturan Simulasi CPNS SKB 2026'
                      : 'Jalur / Ambang Batas CPNS SKD 2026'}
                  </label>
                  <select
                    value={formationPresetId}
                    onChange={(e) => handleChangePreset(e.target.value as CpnsFormationPresetId)}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium focus:border-blue-500 focus:outline-none dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text dark:focus:border-obs-accent"
                  >
                    {availablePresets.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-obs-text-muted">
                    {activePreset.summary}
                  </p>
                </div>

                {activePreset.supportsSkbBonus && (
                  <div className="rounded-lg border border-blue-200/80 bg-blue-50/60 p-3 dark:border-[#10B981]/30 dark:bg-obs-elevated">
                    <Switch
                      checked={skbBonusEnabled}
                      onChange={setSkbBonusEnabled}
                      label="Afirmasi SKB +10% Skor Maks"
                      description="Sesuai KepmenPANRB 674/2026 (KDKMP/KNMP TPK ≥ 120), total dibatasi maks nilai SKB."
                    />
                  </div>
                )}
              </>
            ) : activeDomain === 'UTBK' ? (
              <div className="flex items-start gap-2.5 rounded-lg border border-blue-200/70 bg-blue-50/60 p-3 text-xs dark:border-obs-border dark:bg-obs-elevated">
                <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-[#60A5FA]" />
                <div>
                  <div className="font-semibold text-slate-800 dark:text-obs-text">Format UTBK-SNBT Terbaru</div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600 dark:text-obs-text-muted">
                    Tanpa sistem minus; halaman hasil menampilkan estimasi skor skala 200–1000 & analisis tiap subtes.
                  </p>
                </div>
              </div>
            ) : activeDomain === 'TES_IQ' ? (
              <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200/70 bg-emerald-50/60 p-3 text-xs dark:border-[#10B981]/30 dark:bg-obs-elevated">
                <Brain className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-obs-accent-tint" />
                <div>
                  <div className="font-semibold text-slate-800 dark:text-obs-text">Simulasi Tes IQ</div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600 dark:text-obs-text-muted">
                    Halaman hasil menampilkan estimasi skor IQ simulasi, klasifikasi, serta profil tiap bidang penalaran.
                  </p>
                </div>
              </div>
            ) : null}

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-obs-text-secondary">
                <Clock className="h-3.5 w-3.5 text-slate-400 dark:text-obs-text-muted" />
                Durasi Ujian (Menit)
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
                className="tabular-nums-mono h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text dark:focus:border-obs-accent dark:focus:ring-0"
              />
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-3.5 dark:border-obs-border-subtle">
              <Switch
                checked={shuffleQuestions}
                onChange={setShuffleQuestions}
                label="Acak Urutan Soal"
                description="Mengacak nomor soal agar tidak menghafal urutan."
              />
              <Switch
                checked={shuffleOptions}
                onChange={setShuffleOptions}
                label="Acak Pilihan Jawaban"
                description="Posisi opsi A–E diacak otomatis; kunci tetap akurat."
              />
              <Switch
                checked={allowPause}
                onChange={setAllowPause}
                label="Izinkan Pause Timer"
                description="Aktifkan jika ingin bisa menjeda waktu sementara saat latihan santai."
              />
            </div>

            <div className="rounded-lg border border-transparent bg-slate-50 p-3 text-xs dark:border-obs-border dark:bg-obs-elevated">
              <div className="flex justify-between py-1">
                <span className="text-slate-500 dark:text-obs-text-secondary">Mode</span>
                <span className="font-semibold text-slate-900 dark:text-obs-text">
                  {tab === 'PACKAGE' ? 'Paket Tryout' : 'Latihan Custom'}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500 dark:text-obs-text-secondary">Jumlah Soal</span>
                <span className="tabular-nums-mono font-semibold text-slate-900 dark:text-obs-text">
                  {tab === 'PACKAGE'
                    ? selectedPackage?.categoryRules.reduce((s, r) => s + r.questionCount, 0) ?? 0
                    : totalCustomQuestions}{' '}
                  soal
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500 dark:text-obs-text-secondary">Waktu</span>
                <span className="tabular-nums-mono font-semibold text-slate-900 dark:text-obs-text">
                  {tab === 'PACKAGE' ? pkgDuration : customDuration} menit
                </span>
              </div>
            </div>

            <Button
              size="lg"
              className="w-full"
              loading={starting}
              disabled={tab === 'PACKAGE' ? !selectedPackage : totalCustomQuestions === 0}
              icon={<PlayCircle className="h-4 w-4" />}
              onClick={handleStart}
            >
              Mulai Ujian Sekarang
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
