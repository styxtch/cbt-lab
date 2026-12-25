import { useState } from 'react';
import {
  BookOpen,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileUp,
  MoreHorizontal,
  Pencil,
  Play,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { ExamGroup, ExamPackage } from '../../db/types';
import { useAnimatedPresence } from '../../hooks/useAnimatedPresence';
import {
  isDemoPackage,
  PACKAGE_SORT_OPTIONS,
  type PackageSortOption,
} from '../../utils/sortPackages';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';

interface QuestionBankMobileViewProps {
  loading: boolean;
  groups: ExamGroup[];
  groupMap: Map<string, string>;
  visibleBasePackages: ExamPackage[];
  filteredPackages: ExamPackage[];
  paginatedPackages: ExamPackage[];
  demoPackageCount: number;
  selectedGroupId: string;
  search: string;
  sortBy: PackageSortOption;
  hideDemoPackages: boolean;
  safePage: number;
  pageSize: number;
  onSelectGroup: (groupId: string) => void;
  onSearchChange: (value: string) => void;
  onSortChange: (value: PackageSortOption) => void;
  onToggleHideDemo: () => void;
  onShowDemoPackages: () => void;
  onPageChange: (page: number) => void;
  onOpenDemoModal: () => void;
  onGoToImport: () => void;
  onOpenPackageDetail: (packageId: string) => void;
  onStartPackage: (packageId: string) => void;
  onExportPackage: (packageId: string) => void;
  onDeletePackage: (packageId: string, title: string, totalQuestions: number) => void;
}

export function QuestionBankMobileView({
  loading,
  groups,
  groupMap,
  visibleBasePackages,
  filteredPackages,
  paginatedPackages,
  demoPackageCount,
  selectedGroupId,
  search,
  sortBy,
  hideDemoPackages,
  safePage,
  pageSize,
  onSelectGroup,
  onSearchChange,
  onSortChange,
  onToggleHideDemo,
  onShowDemoPackages,
  onPageChange,
  onOpenDemoModal,
  onGoToImport,
  onOpenPackageDetail,
  onStartPackage,
  onExportPackage,
  onDeletePackage,
}: QuestionBankMobileViewProps) {
  const [filterOpen, setFilterOpen] = useState(false);
  const filterPresence = useAnimatedPresence(filterOpen, 260);
  const [actionPkg, setActionPkg] = useState<{
    id: string;
    title: string;
    totalQuestions: number;
  } | null>(null);
  const actionPresence = useAnimatedPresence(Boolean(actionPkg), 260);

  const hasCustomFilter = hideDemoPackages || sortBy !== 'newest';

  return (
    <div className="space-y-3.5">
      {/* Compact 1-Row Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
            Bank Soal
          </h1>
          <p className="text-xs text-slate-500 dark:text-obs-text-secondary">
            {visibleBasePackages.length} paket lokal siap latih
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenDemoModal}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-900/10 bg-white px-2.5 text-xs font-semibold text-slate-700 active:scale-95 dark:border-white/10 dark:bg-obs-card dark:text-obs-text"
          >
            <Sparkles className="h-3.5 w-3.5 text-brand dark:text-brand-tint" />
            Demo
          </button>
          <Button
            size="sm"
            className="h-9 rounded-xl px-3 text-xs"
            icon={<FileUp className="h-3.5 w-3.5" />}
            onClick={onGoToImport}
          >
            Import
          </Button>
        </div>
      </div>

      {/* Search Bar + Filter/Sort Sheet Button */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-obs-text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari paket atau kategori..."
            className="h-10 w-full rounded-xl border border-slate-900/10 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 dark:border-white/10 dark:bg-obs-card dark:text-obs-text dark:placeholder:text-obs-text-muted"
          />
        </div>

        <button
          type="button"
          onClick={() => setFilterOpen(true)}
          aria-label="Urutkan & filter bank soal"
          className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors active:scale-95 ${
            hasCustomFilter
              ? 'border-brand/40 bg-brand/10 text-brand dark:border-brand/50 dark:bg-brand/18 dark:text-brand-tint'
              : 'border-slate-900/10 bg-white text-slate-600 dark:border-white/10 dark:bg-obs-card dark:text-obs-text-secondary'
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" />
          {hasCustomFilter && (
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-brand dark:bg-brand-tint" />
          )}
        </button>
      </div>

      {/* 1-Row Horizontal Scrollable Group Chips */}
      <div className="no-scrollbar -mx-4 flex snap-x scroll-px-4 items-center gap-1.5 overflow-x-auto px-4 py-0.5">
        <button
          type="button"
          onClick={() => onSelectGroup('ALL')}
          className={`shrink-0 snap-start rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
            selectedGroupId === 'ALL'
              ? 'bg-brand text-white'
              : 'border border-slate-900/10 bg-white text-slate-600 dark:border-white/10 dark:bg-obs-card dark:text-obs-text-secondary'
          }`}
        >
          Semua ({visibleBasePackages.length})
        </button>
        {groups.map((group) => {
          const count = visibleBasePackages.filter((p) => p.examGroupId === group.id).length;
          return (
            <button
              key={group.id}
              type="button"
              onClick={() => onSelectGroup(group.id)}
              className={`shrink-0 snap-start rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                selectedGroupId === group.id
                  ? 'bg-brand text-white'
                  : 'border border-slate-900/10 bg-white text-slate-600 dark:border-white/10 dark:bg-obs-card dark:text-obs-text-secondary'
              }`}
            >
              {group.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Package Cards */}
      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-obs-card" />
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
              ? `Ada ${demoPackageCount} paket demo yang disembunyikan.`
              : search
                ? 'Coba kata kunci atau kategori lain.'
                : 'Unggah file soal (Excel/CSV/JSON) atau muat paket demo bawaan.'
          }
          action={
            visibleBasePackages.length === 0 && hideDemoPackages && demoPackageCount > 0 ? (
              <Button variant="secondary" icon={<Eye className="h-4 w-4" />} onClick={onShowDemoPackages}>
                Tampilkan Paket Demo
              </Button>
            ) : !search ? (
              <div className="flex flex-wrap justify-center gap-2">
                <Button icon={<FileUp className="h-4 w-4" />} onClick={onGoToImport}>
                  Import Soal
                </Button>
                <Button variant="secondary" icon={<Sparkles className="h-4 w-4" />} onClick={onOpenDemoModal}>
                  Muat Demo
                </Button>
              </div>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-2.5">
          {paginatedPackages.map((pkg) => {
            const totalQuestions = pkg.categoryRules.reduce((sum, r) => sum + r.questionCount, 0);
            const hasPassingGrade = pkg.categoryRules.some((r) => r.passingGrade !== null);
            const isDemo = isDemoPackage(pkg);
            const categorySummary = pkg.categoryRules
              .slice(0, 3)
              .map((r) => `${r.categoryCode || r.categoryName} (${r.questionCount})`)
              .join(' · ');
            const extraCats = Math.max(0, pkg.categoryRules.length - 3);

            return (
              <div
                key={pkg.id}
                className="surface-card relative overflow-hidden rounded-2xl border border-slate-900/8 bg-white p-3.5 dark:border-white/8 dark:bg-obs-card"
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

                {/* Top Badges */}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1">
                    <Badge variant="primary" className="px-2 py-0 text-[10.5px]">
                      {groupMap.get(pkg.examGroupId) ?? 'Umum'}
                    </Badge>
                    {isDemo ? (
                      <Badge variant="warning" className="px-1.5 py-0 text-[10px]">
                        DEMO
                      </Badge>
                    ) : (
                      <Badge variant="neutral" className="px-1.5 py-0 text-[10px]">
                        {pkg.sourceFormat}
                      </Badge>
                    )}
                    {hasPassingGrade && (
                      <Badge variant="success" className="px-1.5 py-0 text-[10px]">
                        PG
                      </Badge>
                    )}
                  </div>

                  <button
                    type="button"
                    aria-label={`Opsi lainnya untuk ${pkg.title}`}
                    onClick={() =>
                      setActionPkg({ id: pkg.id, title: pkg.title, totalQuestions })
                    }
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 active:bg-light-elevated dark:text-obs-text-muted dark:active:bg-obs-elevated"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                </div>

                {/* Title & Compact Meta */}
                <button
                  type="button"
                  onClick={() => onOpenPackageDetail(pkg.id)}
                  className="relative z-10 mt-2 block w-full text-left"
                >
                  <h3 className="line-clamp-2 text-[14.5px] font-bold leading-snug text-slate-900 dark:text-obs-text">
                    {pkg.title}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-slate-500 dark:text-obs-text-secondary">
                    <span className="tabular-nums-mono font-semibold text-slate-700 dark:text-obs-text">
                      {totalQuestions} soal
                    </span>
                    <span>·</span>
                    <span className="tabular-nums-mono inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {pkg.defaultDurationMinutes} mnt
                    </span>
                  </div>
                  {categorySummary && (
                    <div className="mt-1 truncate text-[11px] text-slate-400 dark:text-obs-text-muted">
                      {categorySummary}
                      {extraCats > 0 ? ` +${extraCats} subtes` : ''}
                    </div>
                  )}
                </button>

                {/* Bottom Action Row */}
                <div className="relative z-10 mt-3 flex items-center gap-2 border-t border-slate-900/6 pt-2.5 dark:border-white/6">
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-8 flex-1 rounded-xl text-xs"
                    icon={<Pencil className="h-3.5 w-3.5" />}
                    onClick={() => onOpenPackageDetail(pkg.id)}
                  >
                    Kelola Soal
                  </Button>
                  <Button
                    size="sm"
                    className="h-8 flex-1 rounded-xl text-xs"
                    icon={<Play className="h-3.5 w-3.5" />}
                    onClick={() => onStartPackage(pkg.id)}
                  >
                    Mulai Ujian
                  </Button>
                </div>
              </div>
            );
          })}

          <Pagination
            currentPage={safePage}
            totalItems={filteredPackages.length}
            pageSize={pageSize}
            onPageChange={onPageChange}
            itemLabel="paket"
          />
        </div>
      )}

      {/* Filter & Sort Bottom Sheet */}
      {filterPresence.mounted && (
        <div className="fixed inset-0 z-40 flex items-end">
          <div
            className={`sheet-backdrop-transition fixed inset-0 bg-slate-950/50 backdrop-blur-xs dark:bg-black/65 ${
              filterPresence.visible ? 'opacity-100' : 'opacity-0'
            }`}
            onClick={() => setFilterOpen(false)}
          />
          <div
            className={`sheet-panel-transition obs-overlay-shadow relative z-10 w-full rounded-t-[24px] border-t border-slate-200 bg-white px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl dark:border-obs-border dark:bg-obs-card ${
              filterPresence.visible ? 'translate-y-0' : 'translate-y-full'
            }`}
          >
            <div className="mb-3 flex justify-center">
              <div className="h-1 w-10 rounded-full bg-slate-300 dark:bg-white/20" />
            </div>
            <div className="mb-3.5 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 dark:text-obs-text">
                Urutkan &amp; Filter
              </span>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                aria-label="Tutup filter"
                className="rounded-lg p-1.5 text-slate-500 dark:text-obs-text-secondary"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-obs-text-muted">
                  Urutkan Paket
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {PACKAGE_SORT_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        onSortChange(opt.value);
                        setFilterOpen(false);
                      }}
                      className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                        sortBy === opt.value
                          ? 'border-brand bg-brand/10 text-brand dark:border-brand dark:bg-brand/18 dark:text-brand-tint'
                          : 'border-slate-900/8 bg-light-elevated/60 text-slate-700 dark:border-white/8 dark:bg-obs-elevated dark:text-obs-text-secondary'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {demoPackageCount > 0 && (
                <button
                  type="button"
                  onClick={onToggleHideDemo}
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-xs font-semibold ${
                    hideDemoPackages
                      ? 'border-brand/40 bg-brand/10 text-brand dark:border-brand/50 dark:bg-brand/18 dark:text-brand-tint'
                      : 'border-slate-900/10 bg-light-elevated/60 text-slate-700 dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    {hideDemoPackages ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    <span>
                      {hideDemoPackages
                        ? `Tampilkan Paket Demo (${demoPackageCount})`
                        : `Sembunyikan Paket Demo (${demoPackageCount})`}
                    </span>
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Package Action Sheet (Export / Delete) */}
      {actionPresence.mounted && actionPkg && (
        <div className="fixed inset-0 z-40 flex items-end">
          <div
            className={`sheet-backdrop-transition fixed inset-0 bg-slate-950/50 backdrop-blur-xs dark:bg-black/65 ${
              actionPresence.visible ? 'opacity-100' : 'opacity-0'
            }`}
            onClick={() => setActionPkg(null)}
          />
          <div
            className={`sheet-panel-transition obs-overlay-shadow relative z-10 w-full rounded-t-[24px] border-t border-slate-200 bg-white px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl dark:border-obs-border dark:bg-obs-card ${
              actionPresence.visible ? 'translate-y-0' : 'translate-y-full'
            }`}
          >
            <div className="mb-3 flex justify-center">
              <div className="h-1 w-10 rounded-full bg-slate-300 dark:bg-white/20" />
            </div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="truncate text-sm font-bold text-slate-900 dark:text-obs-text">
                {actionPkg.title}
              </span>
              <button
                type="button"
                onClick={() => setActionPkg(null)}
                aria-label="Tutup aksi paket"
                className="rounded-lg p-1.5 text-slate-500 dark:text-obs-text-secondary"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  const id = actionPkg.id;
                  setActionPkg(null);
                  onExportPackage(id);
                }}
                className="flex w-full items-center gap-2.5 rounded-xl border border-slate-900/8 bg-light-elevated/70 px-3.5 py-3 text-xs font-bold text-slate-800 dark:border-white/8 dark:bg-obs-elevated dark:text-obs-text"
              >
                <Download className="h-4 w-4 text-brand dark:text-brand-tint" />
                <span>Ekspor Paket ke JSON</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = actionPkg;
                  setActionPkg(null);
                  onDeletePackage(target.id, target.title, target.totalQuestions);
                }}
                className="flex w-full items-center gap-2.5 rounded-xl border border-rose-500/20 bg-rose-500/8 px-3.5 py-3 text-xs font-bold text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/12 dark:text-rose-300"
              >
                <Trash2 className="h-4 w-4" />
                <span>Hapus Paket Soal</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
