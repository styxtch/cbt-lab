import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowUpDown,
  BookOpen,
  Clock,
  Download,
  FileUp,
  Pencil,
  Play,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { db } from '../../db/database';
import { seedDemoPackages } from '../../db/demoSeed';
import { packageRepo } from '../../repositories/packageRepo';
import { exportPackageAsJson } from '../../services/importer/templates';
import { confirmDialog } from '../../stores/useConfirmStore';
import { toast } from '../../stores/useToastStore';
import { formatDateTimeId } from '../../utils/formatTime';
import {
  isDemoPackage,
  PACKAGE_SORT_OPTIONS,
  sortPackages,
  type PackageSortOption,
} from '../../utils/sortPackages';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';

const BANK_PAGE_SIZE = 6;

export function QuestionBankPage() {
  const navigate = useNavigate();
  const [selectedGroupId, setSelectedGroupId] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<PackageSortOption>('newest');
  const [page, setPage] = useState<number>(1);
  const [seeding, setSeeding] = useState(false);

  const data = useLiveQuery(async () => {
    const [groups, packages] = await Promise.all([
      db.examGroups.orderBy('createdAt').toArray(),
      db.packages.orderBy('createdAt').reverse().toArray(),
    ]);
    return { groups, packages };
  }, []);

  const groupMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of data?.groups ?? []) {
      map.set(g.id, g.name);
    }
    return map;
  }, [data?.groups]);

  const filteredPackages = useMemo(() => {
    const list = data?.packages ?? [];
    const q = search.trim().toLowerCase();
    const matched = list.filter((pkg) => {
      if (selectedGroupId !== 'ALL' && pkg.examGroupId !== selectedGroupId) {
        return false;
      }
      if (!q) return true;
      const inTitle = pkg.title.toLowerCase().includes(q);
      const inDemo = isDemoPackage(pkg) && 'demo'.includes(q);
      const inCats = pkg.categoryRules.some(
        (r) =>
          r.categoryCode.toLowerCase().includes(q) || r.categoryName.toLowerCase().includes(q)
      );
      return inTitle || inDemo || inCats;
    });
    return sortPackages(matched, sortBy);
  }, [data?.packages, selectedGroupId, search, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredPackages.length / BANK_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedPackages = useMemo(
    () => filteredPackages.slice((safePage - 1) * BANK_PAGE_SIZE, safePage * BANK_PAGE_SIZE),
    [filteredPackages, safePage]
  );

  const handleLoadDemo = async () => {
    setSeeding(true);
    try {
      const res = await seedDemoPackages();
      if (res.alreadyExists) {
        toast.info(
          'Paket demo sudah ada',
          'Seluruh paket demo (CPNS SKD, CPNS SKB, UTBK-SNBT & Tes IQ) sudah tersedia di Bank Soal.'
        );
      } else {
        toast.success('Paket demo dimuat', `${res.packagesCreated} paket (${res.questionsCreated} soal) ditambahkan.`);
      }
    } catch (err) {
      toast.error('Gagal memuat paket demo', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setSeeding(false);
    }
  };

  const handleExport = async (packageId: string) => {
    try {
      const fileName = await exportPackageAsJson(packageId);
      toast.success('Paket diekspor', `File ${fileName} berhasil diunduh.`);
    } catch (err) {
      toast.error('Gagal mengekspor paket', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    }
  };

  const handleDelete = async (packageId: string, title: string, questionCount: number) => {
    const ok = await confirmDialog({
      title: 'Hapus Paket Soal?',
      description: `Paket "${title}" (${questionCount} soal) akan dihapus dari Bank Soal. Riwayat dan review ujian yang pernah kamu kerjakan sebelumnya tetap aman tersimpan.`,
      variant: 'danger',
      confirmText: 'Ya, Hapus Paket',
      cancelText: 'Batal',
    });
    if (!ok) return;

    try {
      await packageRepo.deleteWithQuestions(packageId);
      toast.success('Paket soal dihapus', `"${title}" telah dihapus dari Bank Soal.`);
    } catch (err) {
      toast.error('Gagal menghapus paket', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-obs-text">Bank Soal</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-obs-text-secondary">
            Kelola paket soal berdasarkan jenis ujian & kategori, atau unggah file CSV/JSON baru.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button
            variant="secondary"
            loading={seeding}
            icon={<Sparkles className="h-4 w-4" />}
            onClick={handleLoadDemo}
          >
            Muat Demo
          </Button>
          <Button icon={<FileUp className="h-4 w-4" />} onClick={() => navigate('/bank-soal/import')}>
            Import Soal
          </Button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSelectedGroupId('ALL');
              setPage(1);
            }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              selectedGroupId === 'ALL'
                ? 'bg-slate-900 text-white dark:bg-obs-accent dark:text-obs-canvas dark:font-semibold'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover dark:hover:text-obs-text'
            }`}
          >
            Semua ({data?.packages.length ?? 0})
          </button>
          {(data?.groups ?? []).map((group) => {
            const count = (data?.packages ?? []).filter((p) => p.examGroupId === group.id).length;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => {
                  setSelectedGroupId(group.id);
                  setPage(1);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  selectedGroupId === group.id
                    ? 'bg-blue-600 text-white dark:bg-obs-accent dark:text-obs-canvas dark:font-semibold'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover dark:hover:text-obs-text'
                }`}
              >
                {group.name} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-obs-text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari paket atau kategori..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text dark:placeholder:text-obs-text-muted dark:focus:border-obs-accent dark:focus:ring-0"
            />
          </div>

          <div className="relative flex items-center">
            <ArrowUpDown className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400 dark:text-obs-text-muted" />
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as PackageSortOption);
                setPage(1);
              }}
              aria-label="Urutkan paket"
              className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text dark:focus:border-obs-accent sm:w-auto"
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

      {/* Package Grid */}
      {!data ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-xl bg-slate-200/70 dark:bg-obs-card" />
          ))}
        </div>
      ) : filteredPackages.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title={search ? 'Paket tidak ditemukan' : 'Bank Soal masih kosong'}
          description={
            search
              ? 'Coba kata kunci atau filter jenis ujian lainnya.'
              : 'Unggah file soal dalam format Excel, CSV, atau JSON, atau muat paket demo (CPNS SKD/SKB, UTBK-SNBT & Tes IQ).'
          }
          action={
            !search && (
              <>
                <Button icon={<FileUp className="h-4 w-4" />} onClick={() => navigate('/bank-soal/import')}>
                  Import CSV / JSON
                </Button>
                <Button variant="secondary" icon={<Sparkles className="h-4 w-4" />} onClick={handleLoadDemo}>
                  Muat Paket Demo
                </Button>
              </>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {paginatedPackages.map((pkg) => {
              const totalQuestions = pkg.categoryRules.reduce((sum, r) => sum + r.questionCount, 0);
              const hasPassingGrade = pkg.categoryRules.some((r) => r.passingGrade !== null);
              const isDemo = isDemoPackage(pkg);
              return (
                <Card key={pkg.id} className="min-w-0 flex flex-col justify-between transition-colors hover:border-slate-300 dark:hover:border-obs-hover">
                  <CardContent className="space-y-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="primary">{groupMap.get(pkg.examGroupId) ?? 'Umum'}</Badge>
                        {isDemo ? (
                          <Badge variant="warning">DEMO</Badge>
                        ) : (
                          <Badge variant="neutral">{pkg.sourceFormat}</Badge>
                        )}
                        {hasPassingGrade && <Badge variant="success">Passing Grade</Badge>}
                      </div>
                    <span className="shrink-0 text-[11px] text-slate-400 dark:text-obs-text-muted">
                      {formatDateTimeId(pkg.createdAt)}
                    </span>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => navigate(`/bank-soal/${pkg.id}`)}
                      className="text-left text-base font-semibold text-slate-900 hover:text-blue-600 dark:text-obs-text dark:hover:text-obs-accent-tint"
                    >
                      {pkg.title}
                    </button>
                    {pkg.description && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-obs-text-secondary">
                        {pkg.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {pkg.categoryRules.map((rule) => (
                      <span
                        key={rule.categoryId}
                        className="inline-flex items-center gap-1 rounded-md border border-transparent bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-secondary"
                      >
                        <span>{rule.categoryName}</span>
                        <span className="tabular-nums-mono text-slate-500 dark:text-obs-text-muted">
                          ({rule.questionCount})
                        </span>
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 pt-3.5 dark:border-obs-border-subtle">
                    <div className="flex items-center gap-3 text-xs font-medium text-slate-500 dark:text-obs-text-secondary">
                      <span className="tabular-nums-mono">{totalQuestions} soal</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {pkg.defaultDurationMinutes} mnt
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        title="Lihat & edit soal di paket ini"
                        onClick={() => navigate(`/bank-soal/${pkg.id}`)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:bg-obs-elevated dark:hover:text-obs-text"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        title="Ekspor paket ke JSON"
                        onClick={() => handleExport(pkg.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:bg-obs-elevated dark:hover:text-obs-text"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        title="Hapus paket"
                        onClick={() => handleDelete(pkg.id, pkg.title, totalQuestions)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-obs-text-secondary dark:hover:bg-[#EF4444]/12 dark:hover:text-obs-danger"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <Button
                        size="sm"
                        icon={<Play className="h-3.5 w-3.5" />}
                        onClick={() => navigate(`/exam/setup?packageId=${pkg.id}`)}
                      >
                        Mulai
                      </Button>
                    </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Pagination
            currentPage={safePage}
            totalItems={filteredPackages.length}
            pageSize={BANK_PAGE_SIZE}
            onPageChange={setPage}
            itemLabel="paket"
          />
        </div>
      )}
    </div>
  );
}
