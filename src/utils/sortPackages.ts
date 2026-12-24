import type { ExamPackage } from '../db/types';

export type PackageSortOption =
  | 'newest'
  | 'oldest'
  | 'title_asc'
  | 'title_desc'
  | 'questions_desc'
  | 'duration_desc';

export const PACKAGE_SORT_OPTIONS: Array<{ value: PackageSortOption; label: string }> = [
  { value: 'newest', label: 'Terbaru' },
  { value: 'oldest', label: 'Terlama' },
  { value: 'title_asc', label: 'Nama (A–Z)' },
  { value: 'title_desc', label: 'Nama (Z–A)' },
  { value: 'questions_desc', label: 'Soal Terbanyak' },
  { value: 'duration_desc', label: 'Durasi Terlama' },
];

function getTotalQuestions(pkg: ExamPackage): number {
  return pkg.categoryRules.reduce((sum, r) => sum + r.questionCount, 0);
}

function compareBySortOption(a: ExamPackage, b: ExamPackage, sortBy: PackageSortOption): number {
  switch (sortBy) {
    case 'oldest':
      return a.createdAt - b.createdAt;
    case 'title_asc':
      return a.title.localeCompare(b.title, 'id');
    case 'title_desc':
      return b.title.localeCompare(a.title, 'id');
    case 'questions_desc':
      return getTotalQuestions(b) - getTotalQuestions(a) || b.createdAt - a.createdAt;
    case 'duration_desc':
      return b.defaultDurationMinutes - a.defaultDurationMinutes || b.createdAt - a.createdAt;
    case 'newest':
    default:
      return b.createdAt - a.createdAt;
  }
}

export function sortPackages(packages: ExamPackage[], sortBy: PackageSortOption): ExamPackage[] {
  return [...packages].sort((a, b) => {
    // Paket buatan user selalu berada di atas paket demo pada semua mode urutan
    const demoDiff = Number(isDemoPackage(a)) - Number(isDemoPackage(b));
    if (demoDiff !== 0) return demoDiff;
    return compareBySortOption(a, b, sortBy);
  });
}

export function isDemoPackage(pkg: Pick<ExamPackage, 'isDemo' | 'sourceFormat'>): boolean {
  return Boolean(pkg.isDemo) || pkg.sourceFormat === 'DEMO';
}
