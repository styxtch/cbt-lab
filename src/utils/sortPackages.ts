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

export function sortPackages(packages: ExamPackage[], sortBy: PackageSortOption): ExamPackage[] {
  const copy = [...packages];
  switch (sortBy) {
    case 'oldest':
      return copy.sort((a, b) => a.createdAt - b.createdAt);
    case 'title_asc':
      return copy.sort((a, b) => a.title.localeCompare(b.title, 'id'));
    case 'title_desc':
      return copy.sort((a, b) => b.title.localeCompare(a.title, 'id'));
    case 'questions_desc':
      return copy.sort((a, b) => getTotalQuestions(b) - getTotalQuestions(a) || b.createdAt - a.createdAt);
    case 'duration_desc':
      return copy.sort(
        (a, b) => b.defaultDurationMinutes - a.defaultDurationMinutes || b.createdAt - a.createdAt
      );
    case 'newest':
    default:
      return copy.sort((a, b) => b.createdAt - a.createdAt);
  }
}

export function isDemoPackage(pkg: Pick<ExamPackage, 'isDemo' | 'sourceFormat'>): boolean {
  return Boolean(pkg.isDemo) || pkg.sourceFormat === 'DEMO';
}
