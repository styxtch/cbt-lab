import { beforeEach, describe, expect, it } from 'vitest';
import { clearAllDatabaseData, db } from '../../db/database';
import { seedDemoPackages } from '../../db/demoSeed';
import { packageRepo } from '../../repositories/packageRepo';
import { questionRepo } from '../../repositories/questionRepo';
import { sessionRepo } from '../../repositories/sessionRepo';
import {
  createExamSession,
  projectActiveRunnerQuestions,
  resolveSessionState,
  submitExamSession,
} from '../examEngine';

describe('examEngine', () => {
  beforeEach(async () => {
    await clearAllDatabaseData();
  });

  it('grades shuffled options accurately and keeps active runner projection free of answer keys', async () => {
    await seedDemoPackages();
    const cpnsPkg = (await db.packages.toArray()).find((p) => p.title.includes('SKD CPNS'))!;

    const session = await createExamSession({
      mode: 'PACKAGE',
      packageId: cpnsPkg.id,
      shuffleQuestions: true,
      shuffleOptions: true,
    });

    const answers = await sessionRepo.getAnswersBySession(session.id);
    const runnerQs = projectActiveRunnerQuestions(answers);

    // Pastikan tidak ada properti kunci jawaban di proyeksi runner
    for (const rq of runnerQs) {
      expect('explanation' in rq).toBe(false);
      for (const opt of rq.options) {
        expect('isCorrect' in opt).toBe(false);
        expect('scoreWeight' in opt).toBe(false);
      }
    }

    // Jawab seluruh soal dengan jawaban terbaik berdasarkan snapshot asli
    for (const ans of answers) {
      const snap = ans.questionSnapshot;
      let bestLabel: string;
      if (snap.scoringType === 'WEIGHTED_OPTION') {
        const best = [...snap.options].sort((a, b) => (b.scoreWeight ?? 0) - (a.scoreWeight ?? 0))[0];
        bestLabel = best.label;
      } else {
        bestLabel = snap.options.find((o) => o.isCorrect)!.label;
      }
      await sessionRepo.updateAnswer(ans.id, { selectedOptionLabel: bestLabel });
    }

    const submitted = await submitExamSession(session.id);
    expect(submitted.status).toBe('SUBMITTED');
    expect(submitted.totalScore).toBe(submitted.maxPossibleScore);
    expect(submitted.isPassed).toBe(true);
  });

  it('auto-submits an IN_PROGRESS session when timer expires while tab was closed', async () => {
    await seedDemoPackages();
    const pkg = (await db.packages.toArray())[0];

    const session = await createExamSession({
      mode: 'PACKAGE',
      packageId: pkg.id,
      durationMinutes: 1,
      shuffleQuestions: false,
      shuffleOptions: false,
    });

    // Simulasi 120 detik berlalu sejak lastTickAt
    const futureNow = session.lastTickAt + 120_000;
    const resolved = await resolveSessionState(session.id, futureNow);

    expect(resolved.autoSubmitted).toBe(true);
    expect(resolved.session.status).toBe('SUBMITTED');
    expect(resolved.session.remainingSeconds).toBe(0);
  });

  it('preserves review question snapshots even after the source package is deleted', async () => {
    await seedDemoPackages();
    const pkg = (await db.packages.toArray())[0];

    const session = await createExamSession({
      mode: 'PACKAGE',
      packageId: pkg.id,
      shuffleQuestions: false,
      shuffleOptions: false,
    });
    await submitExamSession(session.id);

    // Hapus paket sumber & semua soalnya
    await packageRepo.deleteWithQuestions(pkg.id);

    const remainingPkg = await db.packages.get(pkg.id);
    expect(remainingPkg).toBeUndefined();

    // Snapshot pada sessionAnswers tetap utuh untuk mode Review
    const answers = await sessionRepo.getAnswersBySession(session.id);
    expect(answers.length).toBeGreaterThan(0);
    expect(answers[0].questionSnapshot.stem.length).toBeGreaterThan(5);
    expect(answers[0].questionSnapshot.options.length).toBeGreaterThanOrEqual(4);
  });

  it('preserves authored question order per category when shuffleQuestions is false', async () => {
    await seedDemoPackages();
    const cpnsPkg = (await db.packages.toArray()).find((p) => p.title.includes('SKD CPNS'))!;

    const session = await createExamSession({
      mode: 'PACKAGE',
      packageId: cpnsPkg.id,
      shuffleQuestions: false,
      shuffleOptions: false,
    });

    const answers = await sessionRepo.getAnswersBySession(session.id);
    expect(answers[0].questionSnapshot.categoryCode).toBe('TWK');
    expect(answers[0].questionSnapshot.stem).toContain('sila ketiga Pancasila');
    expect(answers[5].questionSnapshot.categoryCode).toBe('TIU');
    expect(answers[5].questionSnapshot.stem).toContain('3x + 7 = 28');
    expect(answers[10].questionSnapshot.categoryCode).toBe('TKP');
  });

  it('freezes remaining time across reload when allowPause is enabled and session is paused', async () => {
    await seedDemoPackages();
    const pkg = (await db.packages.toArray())[0];

    const session = await createExamSession({
      mode: 'PACKAGE',
      packageId: pkg.id,
      durationMinutes: 2,
      shuffleQuestions: false,
      shuffleOptions: false,
      allowPause: true,
    });

    await sessionRepo.updateSession(session.id, { isPaused: true, remainingSeconds: 95 });

    // Simulasi 10 menit berlalu saat dijeda
    const resolved = await resolveSessionState(session.id, session.lastTickAt + 600_000);
    expect(resolved.autoSubmitted).toBe(false);
    expect(resolved.session.status).toBe('IN_PROGRESS');
    expect(resolved.session.isPaused).toBe(true);
    expect(resolved.session.remainingSeconds).toBe(95);
  });

  it('syncs package categoryRules counts automatically when questions are added or deleted', async () => {
    await seedDemoPackages();
    const cpnsPkg = (await db.packages.toArray()).find((p) => p.title.includes('SKD CPNS'))!;
    const twkRule = cpnsPkg.categoryRules.find((r) => r.categoryCode === 'TWK')!;
    expect(twkRule.questionCount).toBe(5);

    const newQuestionId = crypto.randomUUID();
    await questionRepo.saveQuestion({
      id: newQuestionId,
      packageId: cpnsPkg.id,
      categoryId: twkRule.categoryId,
      stem: 'Soal tambahan manual TWK',
      scoringType: 'STANDARD',
      correctScore: 5,
      wrongScore: 0,
      emptyScore: 0,
      options: [
        { label: 'A', text: 'Benar', isCorrect: true },
        { label: 'B', text: 'Salah', isCorrect: false },
      ],
      createdAt: Date.now(),
    });

    const afterAdd = (await db.packages.get(cpnsPkg.id))!;
    expect(afterAdd.categoryRules.find((r) => r.categoryCode === 'TWK')?.questionCount).toBe(6);

    await questionRepo.deleteQuestion(newQuestionId);
    const afterDelete = (await db.packages.get(cpnsPkg.id))!;
    expect(afterDelete.categoryRules.find((r) => r.categoryCode === 'TWK')?.questionCount).toBe(5);
  });

  it('seeds all 4 demo packages (CPNS SKD 2026, CPNS SKB TI & ASN, UTBK-SNBT 7 subtests, Tes IQ with SVGs)', async () => {
    const res = await seedDemoPackages();
    expect(res.packagesCreated).toBe(4);
    expect(res.questionsCreated).toBe(53); // 15 SKD + 14 UTBK + 12 SKB + 12 IQ

    const pkgs = await db.packages.toArray();
    const skdPkg = pkgs.find((p) => p.title.includes('SKD CPNS'))!;
    const skbPkg = pkgs.find((p) => p.title.includes('SKB CPNS'))!;
    const utbkPkg = pkgs.find((p) => p.title.includes('UTBK-SNBT'))!;
    const iqPkg = pkgs.find((p) => p.title.includes('Tes IQ'))!;

    const [skdQs, skbQs, utbkQs, iqQs] = await Promise.all([
      questionRepo.listByPackage(skdPkg.id),
      questionRepo.listByPackage(skbPkg.id),
      questionRepo.listByPackage(utbkPkg.id),
      questionRepo.listByPackage(iqPkg.id),
    ]);

    expect(skdQs.every((q) => Boolean(q.topic))).toBe(true);
    expect(skdQs.some((q) => q.topic === 'Verbal - Penalaran Induktif')).toBe(true);
    expect(skdQs.find((q) => q.topic === 'Figural - Serial')?.imageUrl).toContain('data:image/svg+xml');

    expect(skbPkg.categoryRules.map((r) => r.categoryCode)).toEqual(['SKB-TI', 'SKB-ASN']);
    expect(skbQs).toHaveLength(12);

    expect(utbkPkg.categoryRules.map((r) => r.categoryCode)).toEqual([
      'PU',
      'PPU',
      'PBM',
      'PK',
      'LBI',
      'LBE',
      'PM',
    ]);
    expect(utbkQs).toHaveLength(14);
    expect(utbkQs.every((q) => q.wrongScore === 0)).toBe(true);

    expect(iqPkg.categoryRules.map((r) => r.categoryCode)).toEqual(['IQ-LOG', 'IQ-NUM', 'IQ-FIG']);
    expect(iqQs).toHaveLength(12);
    expect(iqQs.filter((q) => q.imageUrl?.includes('data:image/svg+xml'))).toHaveLength(2);
  });
});
