import { useState } from 'react';
import {
  BookOpen,
  Brain,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  GraduationCap,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { detectExamDomain, type ExamDomain } from '../../constants/examCatalog';
import type { ExamGroup, ExamPackage } from '../../db/types';
import { useAnimatedPresence } from '../../hooks/useAnimatedPresence';
import {
  isDemoPackage,
  PACKAGE_SORT_OPTIONS,
  type PackageSortOption,
} from '../../utils/sortPackages';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Pagination } from '../../components/ui/Pagination';

const DOMAIN_ICON: Record<ExamDomain, { icon: typeof BookOpen; iconBg: string }> = {
  CPNS_SKD: {
    icon: ShieldCheck,
    iconBg: 'bg-[#3B5BDB]/12 text-brand dark:bg-[#3B5BDB]/18 dark:text-brand-tint',
  },
  CPNS_SKB: {
    icon: ShieldCheck,
    iconBg: 'bg-sky-500/12 text-sky-600 dark:bg-sky-400/16 dark:text-sky-300',
  },
  UTBK: {
    icon: GraduationCap,
    iconBg: 'bg-violet-500/12 text-violet-600 dark:bg-violet-400/16 dark:text-violet-300',
  },
  TES_IQ: {
    icon: Brain,
    iconBg: 'bg-emerald-500/12 text-emerald-600 dark:bg-[#10B981]/16 dark:text-obs-accent-tint',
  },
  OTHER: {
    icon: BookOpen,
    iconBg: 'bg-[#3B5BDB]/10 text-brand dark:bg-[#3B5BDB]/16 dark:text-brand-tint',
  },
};

interface ExamSetupMobileLobbyProps {
  groups: ExamGroup[];
  groupNameById: Map<string, string>;
  visibleBasePackages: ExamPackage[];
  filteredAndSortedPackages: ExamPackage[];
  paginatedPackages: ExamPackage[];
  demoPackageCount: number;
  selectedPkgId: string;
  configOpen: boolean;
  pkgSearch: string;
  pkgGroupFilter: string;
  pkgSortBy: PackageSortOption;
  hideDemoPackages: boolean;
  safePkgPage: number;
  pageSize: number;
  onSearchChange: (val: string) => void;
  onGroupFilterChange: (groupId: string) => void;
  onSortChange: (val: PackageSortOption) => void;
  onToggleHideDemo: () => void;
  onShowDemoPackages: () => void;
  onResetFilters: () => void;
  onPageChange: (page: number) => void;
  onSelectPackage: (pkgId: string) => void;
  onGoToImport: () => void;
}

export function ExamSetupMobileLobby({
  groups,
  groupNameById,
  visibleBasePackages,
  filteredAndSortedPackages,
  paginatedPackages,
  demoPackageCount,
  selectedPkgId,
  configOpen,
  pkgSearch,
  pkgGroupFilter,
  pkgSortBy,
  hideDemoPackages,
  safePkgPage,
  pageSize,
  onSearchChange,
  onGroupFilterChange,
  onSortChange,
  onToggleHideDemo,
  onShowDemoPackages,
  onResetFilters,
  onPageChange,
  onSelectPackage,
  onGoToImport,
}: ExamSetupMobileLobbyProps) {
  const [filterOpen, setFilterOpen] = useState(false);
  const filterPresence = useAnimatedPresence(filterOpen, 260);
  const hasCustomFilter = hideDemoPackages || pkgSortBy !== 'newest';

  return (
    <div className="space-y-3">
      {/* Search + Filter/Sort Sheet Trigger */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-obs-text-muted" />
          <input
            type="text"
            value={pkgSearch}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari paket tryout..."
            className="h-10 w-full rounded-xl border border-slate-900/10 bg-white pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 dark:border-white/10 dark:bg-obs-card dark:text-obs-text dark:placeholder:text-obs-text-muted"
          />
          {pkgSearch && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 dark:text-obs-text-muted"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setFilterOpen(true)}
          aria-label="Urutkan & filter paket"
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

      {/* Horizontal Scrollable Group Chips */}
      {groups.length > 1 && (
        <div className="no-scrollbar -mx-4 flex snap-x scroll-px-4 items-center gap-1.5 overflow-x-auto px-4 py-0.5">
          <button
            type="button"
            onClick={() => onGroupFilterChange('ALL')}
            className={`shrink-0 snap-start rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
              pkgGroupFilter === 'ALL'
                ? 'bg-brand text-white'
                : 'border border-slate-900/10 bg-white text-slate-600 dark:border-white/10 dark:bg-obs-card dark:text-obs-text-secondary'
            }`}
          >
            Semua ({visibleBasePackages.length})
          </button>
          {groups.map((g) => {
            const count = visibleBasePackages.filter((p) => p.examGroupId === g.id).length;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => onGroupFilterChange(g.id)}
                className={`shrink-0 snap-start rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  pkgGroupFilter === g.id
                    ? 'bg-brand text-white'
                    : 'border border-slate-900/10 bg-white text-slate-600 dark:border-white/10 dark:bg-obs-card dark:text-obs-text-secondary'
                }`}
              >
                {g.name} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Compact Scannable Package List */}
      {filteredAndSortedPackages.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-900/14 bg-white px-4 py-8 text-center dark:border-white/12 dark:bg-obs-card">
          <p className="text-sm font-bold text-slate-800 dark:text-obs-text">
            {visibleBasePackages.length === 0 && hideDemoPackages
              ? 'Semua paket saat ini adalah paket demo'
              : 'Tidak ada paket yang cocok'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-obs-text-muted">
            {visibleBasePackages.length === 0 && hideDemoPackages
              ? 'Tampilkan kembali paket demo atau impor soal milikmu.'
              : 'Coba kata kunci lain atau ubah filter jenis ujian.'}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {visibleBasePackages.length === 0 && hideDemoPackages ? (
              <>
                <Button size="sm" variant="secondary" icon={<Eye className="h-3.5 w-3.5" />} onClick={onShowDemoPackages}>
                  Tampilkan Demo
                </Button>
                <Button size="sm" onClick={onGoToImport}>
                  Import Soal
                </Button>
              </>
            ) : (
              <Button size="sm" variant="secondary" onClick={onResetFilters}>
                Reset Filter
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {paginatedPackages.map((pkg) => {
            const totalQ = pkg.categoryRules.reduce((sum, r) => sum + r.questionCount, 0);
            const groupName = groupNameById.get(pkg.examGroupId) ?? 'Umum';
            const isDemo = isDemoPackage(pkg);
            const isActiveTarget = configOpen && pkg.id === selectedPkgId;
            const domain = detectExamDomain(groupName, pkg.title);
            const visual = DOMAIN_ICON[domain];
            const DomainIcon = visual.icon;
            const hasPassingGrade = pkg.categoryRules.some((r) => r.passingGrade !== null);

            return (
              <button
                key={pkg.id}
                type="button"
                onClick={() => onSelectPackage(pkg.id)}
                className={`surface-card relative flex w-full items-center gap-3 overflow-hidden rounded-2xl border-[1.5px] p-3.5 text-left transition-all active:scale-[0.99] ${
                  isActiveTarget
                    ? 'border-brand bg-[#3B5BDB]/8 dark:border-brand dark:bg-[#3B5BDB]/14'
                    : 'border-slate-900/8 bg-white dark:border-white/8 dark:bg-obs-card'
                }`}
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

                <div
                  className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${visual.iconBg}`}
                >
                  <DomainIcon className="h-5 w-5" />
                </div>

                <div className="relative z-10 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1">
                    <Badge variant="primary" className="px-1.5 py-0 text-[10px]">
                      {groupName}
                    </Badge>
                    {isDemo && (
                      <Badge variant="warning" className="px-1.5 py-0 text-[10px]">
                        DEMO
                      </Badge>
                    )}
                    {hasPassingGrade && (
                      <Badge variant="success" className="px-1.5 py-0 text-[10px]">
                        PG
                      </Badge>
                    )}
                  </div>

                  <div className="mt-1 line-clamp-2 text-[14px] font-bold leading-snug text-slate-900 dark:text-obs-text">
                    {pkg.title}
                  </div>

                  <div className="mt-1 flex items-center gap-2 text-[11.5px] text-slate-500 dark:text-obs-text-secondary">
                    <span className="tabular-nums-mono font-semibold text-slate-700 dark:text-obs-text">
                      {totalQ} soal
                    </span>
                    <span>·</span>
                    <span className="tabular-nums-mono inline-flex items-center gap-0.5">
                      <Clock className="h-3 w-3" />
                      {pkg.defaultDurationMinutes} mnt
                    </span>
                  </div>
                </div>

                <ChevronRight className="relative z-10 h-4 w-4 shrink-0 text-slate-400 dark:text-obs-text-muted" />
              </button>
            );
          })}

          <Pagination
            currentPage={safePkgPage}
            totalItems={filteredAndSortedPackages.length}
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
                Urutkan &amp; Filter Paket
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
                  Urutkan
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
                        pkgSortBy === opt.value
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
    </div>
  );
}
