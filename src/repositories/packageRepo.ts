import { db } from '../db/database';
import type { ExamPackage, PackageCategoryRule } from '../db/types';

export async function syncPackageCategoryRules(packageId: string): Promise<PackageCategoryRule[]> {
  const pkg = await db.packages.get(packageId);
  if (!pkg) return [];

  const [questions, categories] = await Promise.all([
    db.questions.where('packageId').equals(packageId).toArray(),
    db.categories.where('examGroupId').equals(pkg.examGroupId).toArray(),
  ]);

  const catMap = new Map(categories.map((c) => [c.id, c]));
  const existingPgMap = new Map(pkg.categoryRules.map((r) => [r.categoryId, r.passingGrade]));
  const existingOrder = pkg.categoryRules.map((r) => r.categoryId);

  const countByCat = new Map<string, number>();
  for (const q of questions) {
    countByCat.set(q.categoryId, (countByCat.get(q.categoryId) ?? 0) + 1);
  }

  const orderedIds: string[] = [];
  for (const id of existingOrder) {
    if (countByCat.has(id)) orderedIds.push(id);
  }
  for (const id of countByCat.keys()) {
    if (!orderedIds.includes(id)) orderedIds.push(id);
  }

  const nextRules: PackageCategoryRule[] = orderedIds.map((catId) => {
    const cat = catMap.get(catId);
    return {
      categoryId: catId,
      categoryCode: cat?.code ?? 'UMUM',
      categoryName: cat?.name ?? 'Umum',
      passingGrade: existingPgMap.has(catId)
        ? existingPgMap.get(catId) ?? null
        : cat?.defaultPassingGrade ?? null,
      questionCount: countByCat.get(catId) ?? 0,
    };
  });

  await db.packages.update(packageId, { categoryRules: nextRules });
  return nextRules;
}

export const packageRepo = {
  async listAll(): Promise<ExamPackage[]> {
    return db.packages.orderBy('createdAt').reverse().toArray();
  },

  async getById(id: string): Promise<ExamPackage | undefined> {
    return db.packages.get(id);
  },

  async create(pkg: ExamPackage): Promise<string> {
    await db.packages.add(pkg);
    return pkg.id;
  },

  async updateMetadata(
    packageId: string,
    changes: {
      title: string;
      description?: string;
      defaultDurationMinutes: number;
      cumulativePassingGrade?: number | null;
      passingGradeByCategoryId?: Record<string, number | null>;
    }
  ): Promise<void> {
    const pkg = await db.packages.get(packageId);
    if (!pkg) throw new Error('Paket soal tidak ditemukan.');

    const updatedRules = pkg.categoryRules.map((rule) => {
      if (
        changes.passingGradeByCategoryId &&
        rule.categoryId in changes.passingGradeByCategoryId
      ) {
        return {
          ...rule,
          passingGrade: changes.passingGradeByCategoryId[rule.categoryId],
        };
      }
      return rule;
    });

    await db.packages.update(packageId, {
      title: changes.title.trim() || pkg.title,
      description: changes.description?.trim() || undefined,
      defaultDurationMinutes: Math.max(1, Math.min(600, Math.round(changes.defaultDurationMinutes))),
      cumulativePassingGrade:
        changes.cumulativePassingGrade !== undefined
          ? changes.cumulativePassingGrade
          : pkg.cumulativePassingGrade ?? null,
      categoryRules: updatedRules,
    });
  },

  async deleteWithQuestions(packageId: string): Promise<void> {
    await db.transaction('rw', [db.packages, db.questions], async () => {
      await db.questions.where('packageId').equals(packageId).delete();
      await db.packages.delete(packageId);
    });
  },
};
