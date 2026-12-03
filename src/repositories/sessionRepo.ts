import { db } from '../db/database';
import type { ExamSession, SessionAnswer } from '../db/types';

export const sessionRepo = {
  async listAll(): Promise<ExamSession[]> {
    return db.sessions.orderBy('startedAt').reverse().toArray();
  },

  async listInProgress(): Promise<ExamSession[]> {
    const rows = await db.sessions.where('status').equals('IN_PROGRESS').toArray();
    return rows.sort((a, b) => b.startedAt - a.startedAt);
  },

  async getById(id: string): Promise<ExamSession | undefined> {
    return db.sessions.get(id);
  },

  async getAnswersBySession(sessionId: string): Promise<SessionAnswer[]> {
    return db.sessionAnswers
      .where('[sessionId+displayOrder]')
      .between([sessionId, 0], [sessionId, Number.MAX_SAFE_INTEGER])
      .toArray();
  },

  async createWithAnswers(session: ExamSession, answers: SessionAnswer[]): Promise<void> {
    await db.transaction('rw', [db.sessions, db.sessionAnswers], async () => {
      await db.sessions.add(session);
      await db.sessionAnswers.bulkAdd(answers);
    });
  },

  async updateSession(sessionId: string, changes: Partial<ExamSession>): Promise<void> {
    await db.sessions.update(sessionId, changes);
  },

  async updateAnswer(answerId: string, changes: Partial<SessionAnswer>): Promise<void> {
    await db.sessionAnswers.update(answerId, changes);
  },

  async deleteSession(sessionId: string): Promise<void> {
    await db.transaction('rw', [db.sessions, db.sessionAnswers], async () => {
      await db.sessionAnswers.where('sessionId').equals(sessionId).delete();
      await db.sessions.delete(sessionId);
    });
  },
};
