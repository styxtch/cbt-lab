import { describe, expect, it } from 'vitest';
import type { ExamPackage } from '../../db/types';
import { isDemoPackage, sortPackages } from '../sortPackages';

function makePkg(overrides: Partial<ExamPackage>): ExamPackage {
  return {
    id: crypto.randomUUID(),
    examGroupId: 'grp-1',
    title: 'Paket',
    defaultDurationMinutes: 20,
    categoryRules: [{ categoryId: 'c1', categoryCode: 'C1', categoryName: 'C1', passingGrade: null, questionCount: 10 }],
    sourceFormat: 'JSON',
    createdAt: 1000,
    ...overrides,
  };
}

describe('sortPackages & isDemoPackage', () => {
  const pA = makePkg({
    title: 'Beta SKB',
    defaultDurationMinutes: 90,
    categoryRules: [{ categoryId: 'c1', categoryCode: 'C1', categoryName: 'C1', passingGrade: null, questionCount: 25 }],
    createdAt: 100,
    isDemo: true,
    sourceFormat: 'DEMO',
  });
  const pB = makePkg({
    title: 'Alpha UTBK',
    defaultDurationMinutes: 30,
    categoryRules: [{ categoryId: 'c1', categoryCode: 'C1', categoryName: 'C1', passingGrade: null, questionCount: 40 }],
    createdAt: 300,
    sourceFormat: 'XLSX',
  });
  const pC = makePkg({
    title: 'Zeta IQ',
    defaultDurationMinutes: 15,
    categoryRules: [{ categoryId: 'c1', categoryCode: 'C1', categoryName: 'C1', passingGrade: null, questionCount: 12 }],
    createdAt: 200,
    sourceFormat: 'CSV',
  });

  it('sorts packages by newest, oldest, title A-Z/Z-A, question count, and duration', () => {
    const list = [pA, pB, pC];
    expect(sortPackages(list, 'newest').map((p) => p.title)).toEqual(['Alpha UTBK', 'Zeta IQ', 'Beta SKB']);
    expect(sortPackages(list, 'oldest').map((p) => p.title)).toEqual(['Beta SKB', 'Zeta IQ', 'Alpha UTBK']);
    expect(sortPackages(list, 'title_asc').map((p) => p.title)).toEqual(['Alpha UTBK', 'Beta SKB', 'Zeta IQ']);
    expect(sortPackages(list, 'title_desc').map((p) => p.title)).toEqual(['Zeta IQ', 'Beta SKB', 'Alpha UTBK']);
    expect(sortPackages(list, 'questions_desc').map((p) => p.title)).toEqual(['Alpha UTBK', 'Beta SKB', 'Zeta IQ']);
    expect(sortPackages(list, 'duration_desc').map((p) => p.title)).toEqual(['Beta SKB', 'Alpha UTBK', 'Zeta IQ']);
  });

  it('identifies demo packages via isDemo flag or DEMO sourceFormat', () => {
    expect(isDemoPackage(pA)).toBe(true);
    expect(isDemoPackage({ isDemo: false, sourceFormat: 'DEMO' })).toBe(true);
    expect(isDemoPackage(pB)).toBe(false);
  });
});
