import { db } from '../db/database';
import type { Category, ExamGroup, ScoringType } from '../db/types';
import { slugify } from '../utils/shuffle';

export const categoryRepo = {
  async listExamGroups(): Promise<ExamGroup[]> {
    return db.examGroups.orderBy('createdAt').toArray();
  },

  async getExamGroupById(id: string): Promise<ExamGroup | undefined> {
    return db.examGroups.get(id);
  },

  async findOrCreateExamGroup(name: string, description?: string): Promise<ExamGroup> {
    const cleanName = name.trim();
    const slug = slugify(cleanName) || 'umum';
    const existing = await db.examGroups.where('slug').equals(slug).first();
    if (existing) {
      return existing;
    }
    const created: ExamGroup = {
      id: crypto.randomUUID(),
      name: cleanName,
      slug,
      description,
      createdAt: Date.now(),
    };
    await db.examGroups.add(created);
    return created;
  },

  async listCategoriesByGroup(examGroupId: string): Promise<Category[]> {
    return db.categories.where('examGroupId').equals(examGroupId).toArray();
  },

  async listAllCategories(): Promise<Category[]> {
    return db.categories.toArray();
  },

  async findOrCreateCategory(params: {
    examGroupId: string;
    parentId?: string | null;
    code: string;
    name?: string;
    defaultScoringType?: ScoringType;
    defaultCorrectScore?: number;
    defaultWrongScore?: number;
    defaultPassingGrade?: number | null;
  }): Promise<Category> {
    const normalizedCode = params.code.trim().toUpperCase();
    const existing = await db.categories
      .where('[examGroupId+code]')
      .equals([params.examGroupId, normalizedCode])
      .first();
    if (existing) {
      if (params.defaultPassingGrade !== undefined && existing.defaultPassingGrade === null && params.defaultPassingGrade !== null) {
        await db.categories.update(existing.id, {
          defaultPassingGrade: params.defaultPassingGrade,
        });
        return { ...existing, defaultPassingGrade: params.defaultPassingGrade };
      }
      return existing;
    }

    const created: Category = {
      id: crypto.randomUUID(),
      examGroupId: params.examGroupId,
      parentId: params.parentId ?? null,
      code: normalizedCode,
      name: (params.name ?? params.code).trim(),
      defaultScoringType: params.defaultScoringType ?? 'STANDARD',
      defaultCorrectScore: params.defaultCorrectScore ?? 5,
      defaultWrongScore: params.defaultWrongScore ?? 0,
      defaultPassingGrade: params.defaultPassingGrade ?? null,
      createdAt: Date.now(),
    };
    await db.categories.add(created);
    return created;
  },
};
