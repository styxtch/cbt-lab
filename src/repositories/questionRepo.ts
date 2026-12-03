import { db, requestPersistentStorage } from '../db/database';
import type { Question } from '../db/types';
import { syncPackageCategoryRules } from './packageRepo';

export const questionRepo = {
  async listByPackage(packageId: string): Promise<Question[]> {
    const rows = await db.questions.where('packageId').equals(packageId).toArray();
    return rows.sort((a, b) => a.createdAt - b.createdAt);
  },

  async listByCategoryIds(categoryIds: string[]): Promise<Question[]> {
    if (categoryIds.length === 0) return [];
    return db.questions.where('categoryId').anyOf(categoryIds).toArray();
  },

  async listAll(): Promise<Question[]> {
    return db.questions.toArray();
  },

  async countAll(): Promise<number> {
    return db.questions.count();
  },

  async bulkAdd(questions: Question[]): Promise<void> {
    await db.questions.bulkAdd(questions);
  },

  async saveQuestion(question: Question): Promise<void> {
    await db.transaction('rw', [db.questions, db.packages, db.categories], async () => {
      await db.questions.put(question);
      await syncPackageCategoryRules(question.packageId);
    });
    await requestPersistentStorage();
  },

  async deleteQuestion(questionId: string): Promise<void> {
    await db.transaction('rw', [db.questions, db.packages, db.categories], async () => {
      const existing = await db.questions.get(questionId);
      if (!existing) return;
      await db.questions.delete(questionId);
      await syncPackageCategoryRules(existing.packageId);
    });
  },
};
