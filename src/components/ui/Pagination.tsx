import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}

function buildPageRange(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }
  if (end < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  itemLabel = 'item',
}: PaginationProps) {
  const totalPages = Math.ceil(totalItems / pageSize);
  if (totalPages <= 1) return null;

  const safePage = Math.max(1, Math.min(currentPage, totalPages));
  const startIdx = (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, safePage * pageSize);
  const pages = buildPageRange(safePage, totalPages);

  return (
    <nav
      aria-label="Navigasi halaman"
      className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="tabular-nums-mono text-xs text-slate-500 dark:text-obs-text-muted">
        Menampilkan <span className="font-semibold text-slate-700 dark:text-obs-text">{startIdx}–{endIdx}</span> dari{' '}
        <span className="font-semibold text-slate-700 dark:text-obs-text">{totalItems}</span> {itemLabel}
      </p>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          aria-label="Halaman sebelumnya"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover dark:hover:text-obs-text"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {pages.map((entry, idx) =>
          entry === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              className="inline-flex h-8 min-w-6 items-center justify-center text-xs text-slate-400 dark:text-obs-text-muted"
            >
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              onClick={() => onPageChange(entry)}
              aria-current={entry === safePage ? 'page' : undefined}
              className={`tabular-nums-mono inline-flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 text-xs font-semibold transition-colors ${
                entry === safePage
                  ? 'border-blue-600 bg-blue-600 text-white dark:border-obs-accent dark:bg-obs-accent dark:text-obs-canvas'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover dark:hover:text-obs-text'
              }`}
            >
              {entry}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          aria-label="Halaman berikutnya"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover dark:hover:text-obs-text"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}
