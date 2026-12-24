import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/database';
import type { ExamPackage, ExamSession } from '../../db/types';
import { sessionRepo } from '../../repositories/sessionRepo';
import { reconcileExpiredSessions } from '../../services/examEngine';
import { confirmDialog } from '../../stores/useConfirmStore';
import { usePreferencesStore } from '../../stores/usePreferencesStore';
import { toast } from '../../stores/useToastStore';
import { confirmResumeSession, type ResumeExamRouteState } from '../../utils/confirmResumeSession';
import { isDemoPackage, sortPackages } from '../../utils/sortPackages';

export interface DashboardState {
  loading: boolean;
  packages: ExamPackage[];
  visiblePackages: ExamPackage[];
  totalQuestions: number;
  sessions: ExamSession[];
  activeSession: ExamSession | null;
  activeAnsweredCount: number;
  activePct: number;
  submittedSessions: ExamSession[];
  recentSessions: ExamSession[];
  passedCount: number;
  avgPercent: number | null;
  bestSession: ExamSession | null;
  avgSecPerQuestion: number | null;
  sessionsThisWeek: number;
  isBrandNew: boolean;
  hideDemoPackages: boolean;
  setHideDemoPackages: (value: boolean) => void;
  demoModalOpen: boolean;
  openDemoModal: () => void;
  closeDemoModal: () => void;
  goToExamSetup: (packageId?: string) => void;
  goToImport: () => void;
  goToHistoryDetail: (sessionId: string) => void;
  goToReview: (sessionId: string) => void;
  handleResumeSession: (session: ExamSession, knownAnsweredCount?: number) => Promise<void>;
  handleCancelActiveSession: (sessionId: string, title: string) => Promise<void>;
}

export function useDashboardState(): DashboardState {
  const navigate = useNavigate();
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const hideDemoPackages = usePreferencesStore((s) => s.hideDemoPackages);
  const setHideDemoPackages = usePreferencesStore((s) => s.setHideDemoPackages);

  const data = useLiveQuery(async () => {
    const [packages, totalQuestions, sessions] = await Promise.all([
      db.packages.orderBy('createdAt').reverse().toArray(),
      db.questions.count(),
      db.sessions.orderBy('startedAt').reverse().toArray(),
    ]);

    const active = sessions.find((s) => s.status === 'IN_PROGRESS') ?? null;
    let activeAnsweredCount = 0;
    if (active) {
      const answers = await db.sessionAnswers.where('sessionId').equals(active.id).toArray();
      activeAnsweredCount = answers.filter((a) => a.selectedOptionLabel !== null).length;
    }

    return { packages, totalQuestions, sessions, activeAnsweredCount };
  }, []);

  useEffect(() => {
    void reconcileExpiredSessions().then((expired) => {
      if (expired.length > 0) {
        toast.info(
          `${expired.length} sesi ujian selesai otomatis`,
          'Waktu ujian habis saat aplikasi ditutup. Hasilnya sudah tersimpan di Riwayat.'
        );
      }
    });
  }, []);

  const handleResumeSession = async (session: ExamSession, knownAnsweredCount?: number) => {
    const ok = await confirmResumeSession(session, knownAnsweredCount);
    if (!ok) return;
    const state: ResumeExamRouteState = {
      showCountdown: true,
      countdownMode: 'RESUME',
      autoResumeAfterCountdown: true,
    };
    navigate(`/exam/${session.id}`, { state });
  };

  const handleCancelActiveSession = async (sessionId: string, title: string) => {
    const ok = await confirmDialog({
      title: 'Batalkan Sesi Berlangsung?',
      description: `Sesi "${title}" yang belum selesai akan dihapus permanen dan tidak masuk riwayat.`,
      variant: 'danger',
      confirmText: 'Ya, Batalkan Sesi',
      cancelText: 'Simpan Sesi',
    });
    if (!ok) return;
    await sessionRepo.deleteSession(sessionId);
    toast.success('Sesi tertunda dibatalkan');
  };

  const packages = data?.packages ?? [];
  const totalQuestions = data?.totalQuestions ?? 0;
  const sessions = data?.sessions ?? [];
  const activeAnsweredCount = data?.activeAnsweredCount ?? 0;

  const visiblePackages = sortPackages(
    hideDemoPackages ? packages.filter((p) => !isDemoPackage(p)) : packages,
    'newest'
  );
  const activeSession = sessions.find((s) => s.status === 'IN_PROGRESS') ?? null;
  const submittedSessions = sessions.filter((s) => s.status === 'SUBMITTED');
  const recentSessions = sessions.slice(0, 4);

  const passedCount = submittedSessions.filter((s) => s.isPassed === true).length;

  const avgPercent =
    submittedSessions.length > 0
      ? Math.round(
          submittedSessions.reduce((acc, s) => {
            const pct =
              s.maxPossibleScore > 0 ? ((s.totalScore ?? 0) / s.maxPossibleScore) * 100 : 0;
            return acc + Math.max(0, pct);
          }, 0) / submittedSessions.length
        )
      : null;

  const bestSession =
    submittedSessions.length > 0
      ? submittedSessions.reduce((best, cur) => {
          const bestPct =
            best.maxPossibleScore > 0 ? (best.totalScore ?? 0) / best.maxPossibleScore : 0;
          const curPct =
            cur.maxPossibleScore > 0 ? (cur.totalScore ?? 0) / cur.maxPossibleScore : 0;
          return curPct > bestPct ? cur : best;
        }, submittedSessions[0])
      : null;

  const avgSecPerQuestion = (() => {
    if (submittedSessions.length === 0) return null;
    let totalElapsed = 0;
    let totalQ = 0;
    for (const s of submittedSessions) {
      const elapsed = Math.max(0, s.durationSeconds - s.remainingSeconds);
      if (s.totalQuestions > 0) {
        totalElapsed += elapsed;
        totalQ += s.totalQuestions;
      }
    }
    return totalQ > 0 ? Math.round(totalElapsed / totalQ) : null;
  })();

  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const sessionsThisWeek = submittedSessions.filter(
    (s) => (s.submittedAt ?? s.startedAt) >= weekAgo
  ).length;

  const isBrandNew = packages.length === 0 && sessions.length === 0;

  const activePct =
    activeSession && activeSession.totalQuestions > 0
      ? Math.round((activeAnsweredCount / activeSession.totalQuestions) * 100)
      : 0;

  return {
    loading: data === undefined,
    packages,
    visiblePackages,
    totalQuestions,
    sessions,
    activeSession,
    activeAnsweredCount,
    activePct,
    submittedSessions,
    recentSessions,
    passedCount,
    avgPercent,
    bestSession,
    avgSecPerQuestion,
    sessionsThisWeek,
    isBrandNew,
    hideDemoPackages,
    setHideDemoPackages,
    demoModalOpen,
    openDemoModal: () => setDemoModalOpen(true),
    closeDemoModal: () => setDemoModalOpen(false),
    goToExamSetup: (packageId?: string) =>
      navigate(packageId ? `/exam/setup?packageId=${packageId}` : '/exam/setup'),
    goToImport: () => navigate('/bank-soal/import'),
    goToHistoryDetail: (sessionId: string) => navigate(`/history/${sessionId}`),
    goToReview: (sessionId: string) => navigate(`/history/${sessionId}/review`),
    handleResumeSession,
    handleCancelActiveSession,
  };
}
