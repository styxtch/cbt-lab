import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowUpDown,
  BookOpen,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileUp,
  Pencil,
  Play,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { db } from '../../db/database';
import { useIsMobile } from '../../hooks/useIsMobile';
import { packageRepo } from '../../repositories/packageRepo';
import { exportPackageAsJson } from '../../services/importer/templates';
import { confirmDialog } from '../../stores/useConfirmStore';
import { usePreferencesStore } from '../../stores/usePreferencesStore';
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
import { Select } from '../../components/ui/Select';
import { DemoSeedModal } from '../../components/feedback/DemoSeedModal';
import { QuestionBankMobileView } from './QuestionBankMobileView';

const BANK_PAGE_SIZE = 6;

export function QuestionBankPage() {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [selectedGroupId, setSelectedGroupId] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<PackageSortOption>('newest');
  const [page, setPage] = useState<number>(1);
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const hideDemoPackages = usePreferencesStore((s) => s.hideDemoPackages);
  const setHideDemoPackages = usePreferencesStore((s) => s.setHideDemoPackages);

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

  const demoPackageCount = useMemo(
    () => (data?.packages ?? []).filter((p) => isDemoPackage(p)).length,
    [data?.packages]
  );

  const visibleBasePackages = useMemo(() => {
    const list = data?.packages ?? [];
    return hideDemoPackages ? list.filter((p) => !isDemoPackage(p)) : list;
  }, [data?.packages, hideDemoPackages]);

  const filteredPackages = useMemo(() => {
    const q = search.trim().toLowerCase();
    const matched = visibleBasePackages.filter((pkg) => {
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
  }, [visibleBasePackages, selectedGroupId, search, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredPackages.length / BANK_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedPackages = useMemo(
    () => filteredPackages.slice((safePage - 1) * BANK_PAGE_SIZE, safePage * BANK_PAGE_SIZE),
    [filteredPackages, safePage]
  );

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

  if (isMobile) {
    return (
      <>
        <QuestionBankMobileView
          loading={!data}
          groups={data?.groups ?? []}
          groupMap={groupMap}
          visibleBasePackages={visibleBasePackages}
          filteredPackages={filteredPackages}
          paginatedPackages={paginatedPackages}
          demoPackageCount={demoPackageCount}
          selectedGroupId={selectedGroupId}
          search={search}
          sortBy={sortBy}
          hideDemoPackages={hideDemoPackages}
          safePage={safePage}
          pageSize={BANK_PAGE_SIZE}
          onSelectGroup={(groupId) => {
            setSelectedGroupId(groupId);
            setPage(1);
          }}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          onSortChange={(val) => {
            setSortBy(val);
            setPage(1);
          }}
          onToggleHideDemo={() => {
            setHideDemoPackages(!hideDemoPackages);
            setPage(1);
          }}
          onShowDemoPackages={() => {
            setHideDemoPackages(false);
            setPage(1);
          }}
          onPageChange={setPage}
          onOpenDemoModal={() => setDemoModalOpen(true)}
          onGoToImport={() => navigate('/bank-soal/import')}
          onOpenPackageDetail={(id) => navigate(`/bank-soal/${id}`)}
          onStartPackage={(id) => navigate(`/exam/setup?packageId=${id}`)}
          onExportPackage={(id) => void handleExport(id)}
          onDeletePackage={(id, title, qCount) => void handleDelete(id, title, qCount)}
        />
        <DemoSeedModal open={demoModalOpen} onClose={() => setDemoModalOpen(false)} />
      </>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-obs-text">Bank Soal</h1>
          <p className="mt-1 text-[13.5px] text-slate-600 dark:text-obs-text-secondary">
            Kelola paket soal lokal berdasarkan jenis ujian &amp; kategori, atau unggah file Excel/CSV/JSON baru.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button
            variant="secondary"
            icon={<Sparkles className="h-4 w-4" />}
            onClick={() => setDemoModalOpen(true)}
          >
            Muat Paket Demo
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
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              selectedGroupId === 'ALL'
                ? 'bg-brand text-white'
                : 'border border-slate-900/10 bg-white text-slate-600 hover:bg-light-elevated dark:border-white/10 dark:bg-obs-card dark:text-obs-text-secondary dark:hover:bg-obs-elevated dark:hover:text-obs-text'
            }`}
          >
            Semua ({visibleBasePackages.length})
          </button>
          {(data?.groups ?? []).map((group) => {
            const count = visibleBasePackages.filter((p) => p.examGroupId === group.id).length;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => {
                  setSelectedGroupId(group.id);
                  setPage(1);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  selectedGroupId === group.id
                    ? 'bg-brand text-white'
                    : 'border border-slate-900/10 bg-white text-slate-600 hover:bg-light-elevated dark:border-white/10 dark:bg-obs-card dark:text-obs-text-secondary dark:hover:bg-obs-elevated dark:hover:text-obs-text'
                }`}
              >
                {group.name} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          {demoPackageCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setHideDemoPackages(!hideDemoPackages);
                setPage(1);
              }}
              aria-pressed={hideDemoPackages}
              title={
                hideDemoPackages
                  ? 'Tampilkan kembali paket demo bawaan'
                  : 'Sembunyikan paket demo bawaan'
              }
              className={`inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-[11px] border px-3 text-xs font-semibold transition-colors ${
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
              className="h-10 w-full rounded-[11px] border border-slate-900/10 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 dark:border-white/10 dark:bg-obs-card dark:text-obs-text dark:placeholder:text-obs-text-muted dark:shadow-none dark:focus:border-brand"
            />
          </div>

          <div className="w-full sm:w-44">
            <Select
              value={sortBy}
              onChange={(val) => {
                setSortBy(val as PackageSortOption);
                setPage(1);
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

      {/* Package Grid */}
      {!data ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-[18px] bg-slate-200/70 dark:bg-obs-card" />
          ))}
        </div>
      ) : filteredPackages.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title={
            visibleBasePackages.length === 0 && hideDemoPackages && demoPackageCount > 0
              ? 'Paket demo sedang disembunyikan'
              : search
                ? 'Paket tidak ditemukan'
                : 'Bank Soal masih kosong'
          }
          description={
            visibleBasePackages.length === 0 && hideDemoPackages && demoPackageCount > 0
              ? `Terdapat ${demoPackageCount} paket demo yang disembunyikan. Tampilkan kembali atau unggah paket soal buatanmu.`
              : search
                ? 'Coba kata kunci atau filter jenis ujian lainnya.'
                : 'Unggah file soal dalam format Excel, CSV, atau JSON, atau muat paket demo (CPNS SKD/SKB, UTBK-SNBT & Tes IQ).'
          }
          action={
            visibleBasePackages.length === 0 && hideDemoPackages && demoPackageCount > 0 ? (
              <>
                <Button
                  variant="secondary"
                  icon={<Eye className="h-4 w-4" />}
                  onClick={() => {
                    setHideDemoPackages(false);
                    setPage(1);
                  }}
                >
                  Tampilkan Paket Demo
                </Button>
                <Button icon={<FileUp className="h-4 w-4" />} onClick={() => navigate('/bank-soal/import')}>
                  Import Soal
                </Button>
              </>
            ) : !search ? (
              <>
                <Button icon={<FileUp className="h-4 w-4" />} onClick={() => navigate('/bank-soal/import')}>
                  Import CSV / JSON
                </Button>
                <Button
                  variant="secondary"
                  icon={<Sparkles className="h-4 w-4" />}
                  onClick={() => setDemoModalOpen(true)}
                >
                  Muat Paket Demo
                </Button>
              </>
            ) : undefined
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
                <Card
                  key={pkg.id}
                  interactive
                  className="relative flex min-w-0 flex-col justify-between overflow-hidden"
                >
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${
                      isDemo ? 'bg-amber-500/60 dark:bg-obs-amber/65' : 'bg-brand/55'
                    }`}
                  />
                  <div
                    aria-hidden="true"
                    className="card-motif-blueprint pointer-events-none absolute inset-0"
                  />
                  <CardContent className="relative z-10 flex h-full flex-col justify-between space-y-4 p-5">
                    <div className="space-y-3">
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
                          className="text-left text-base font-bold text-slate-900 transition-colors hover:text-brand dark:text-obs-text dark:hover:text-brand-tint"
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
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-900/6 bg-light-elevated px-2 py-1 text-xs font-medium text-slate-700 dark:border-white/6 dark:bg-obs-elevated dark:text-obs-text-secondary"
                          >
                            <span>{rule.categoryName}</span>
                            <span className="tabular-nums-mono text-slate-500 dark:text-obs-text-muted">
                              ({rule.questionCount})
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-900/6 pt-3.5 dark:border-white/6">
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
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-light-elevated hover:text-slate-900 dark:text-obs-text-secondary dark:hover:bg-obs-elevated dark:hover:text-obs-text"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="Ekspor paket ke JSON"
                          onClick={() => handleExport(pkg.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-light-elevated hover:text-slate-900 dark:text-obs-text-secondary dark:hover:bg-obs-elevated dark:hover:text-obs-text"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="Hapus paket"
                          onClick={() => handleDelete(pkg.id, pkg.title, totalQuestions)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-obs-text-secondary dark:hover:bg-[#EF4444]/12 dark:hover:text-obs-danger"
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

      <DemoSeedModal open={demoModalOpen} onClose={() => setDemoModalOpen(false)} />
    </div>
  );
}
