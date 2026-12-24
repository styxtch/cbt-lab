import { create } from 'zustand';
import type { ActiveRunnerQuestion, ExamSession } from '../db/types';
import { sessionRepo } from '../repositories/sessionRepo';
import {
  projectActiveRunnerQuestions,
  resolveSessionState,
  submitExamSession,
} from '../services/examEngine';
import { toast } from './useToastStore';

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

interface ExamStoreState {
  session: ExamSession | null;
  questions: ActiveRunnerQuestion[];
  currentIndex: number;
  remainingSeconds: number;
  lastTickAt: number;
  lastPersistedRemaining: number;
  saveState: SaveState;
  loading: boolean;
  submitting: boolean;
  isPaused: boolean;
  warned5Min: boolean;
  warned1Min: boolean;

  loadSession: (
    sessionId: string
  ) => Promise<{ status: 'READY' | 'SUBMITTED' | 'NOT_FOUND'; autoSubmitted?: boolean }>;
  goToIndex: (index: number) => void;
  selectOption: (originalLabel: string) => Promise<void>;
  clearAnswer: () => Promise<void>;
  toggleFlag: () => Promise<void>;
  pauseExam: () => Promise<void>;
  resumeExam: () => Promise<void>;
  resetTickClock: () => void;
  tickTimer: () => Promise<{ autoSubmitted: boolean; sessionId?: string }>;
  persistTimerNow: () => Promise<void>;
  submitActiveSession: (autoSubmitted?: boolean) => Promise<ExamSession | null>;
  reset: () => void;
}

export const useExamStore = create<ExamStoreState>((set, get) => ({
  session: null,
  questions: [],
  currentIndex: 0,
  remainingSeconds: 0,
  lastTickAt: Date.now(),
  lastPersistedRemaining: 0,
  saveState: 'idle',
  loading: false,
  submitting: false,
  isPaused: false,
  warned5Min: false,
  warned1Min: false,

  loadSession: async (sessionId) => {
    set({ loading: true });
    try {
      const resolved = await resolveSessionState(sessionId);
      if (resolved.session.status === 'SUBMITTED') {
        set({ loading: false, session: null, questions: [] });
        return { status: 'SUBMITTED', autoSubmitted: resolved.autoSubmitted };
      }

      const runnerQuestions = projectActiveRunnerQuestions(resolved.answers);
      const firstUnansweredIdx = runnerQuestions.findIndex((q) => !q.selectedOptionLabel);
      const startIndex = firstUnansweredIdx >= 0 ? firstUnansweredIdx : 0;
      const rem = resolved.session.remainingSeconds;

      set({
        session: resolved.session,
        questions: runnerQuestions,
        currentIndex: startIndex,
        remainingSeconds: rem,
        lastTickAt: resolved.session.lastTickAt,
        lastPersistedRemaining: rem,
        saveState: 'saved',
        loading: false,
        submitting: false,
        isPaused: Boolean(resolved.session.allowPause && resolved.session.isPaused),
        warned5Min: rem <= 300,
        warned1Min: rem <= 60,
      });
      return { status: 'READY' };
    } catch {
      set({ loading: false, session: null, questions: [] });
      return { status: 'NOT_FOUND' };
    }
  },

  goToIndex: (index) => {
    const { questions, currentIndex, session } = get();
    const total = questions.length;
    if (total === 0) return;
    const bounded = Math.max(0, Math.min(total - 1, index));
    if (bounded === currentIndex) return;

    // Persist durasi soal yang baru saja ditinggalkan ke IndexedDB
    const leaving = questions[currentIndex];
    if (session && session.status === 'IN_PROGRESS' && leaving) {
      void sessionRepo.updateAnswer(leaving.answerId, {
        timeSpentSeconds: leaving.timeSpentSeconds,
      });
    }

    set({ currentIndex: bounded });
  },

  selectOption: async (originalLabel) => {
    const { questions, currentIndex, session } = get();
    if (!session || session.status !== 'IN_PROGRESS') return;
    const target = questions[currentIndex];
    if (!target || target.selectedOptionLabel === originalLabel) return;

    const updated = questions.map((q, i) =>
      i === currentIndex ? { ...q, selectedOptionLabel: originalLabel } : q
    );
    set({ questions: updated, saveState: 'saving' });

    try {
      await sessionRepo.updateAnswer(target.answerId, {
        selectedOptionLabel: originalLabel,
        timeSpentSeconds: target.timeSpentSeconds,
        answeredAt: Date.now(),
      });
      set({ saveState: 'saved' });
    } catch {
      set({ saveState: 'error' });
      toast.error(
        'Gagal menyimpan jawaban',
        'Penyimpanan browser mungkin penuh. Coba cadangkan atau bersihkan riwayat lama.'
      );
    }
  },

  clearAnswer: async () => {
    const { questions, currentIndex, session } = get();
    if (!session || session.status !== 'IN_PROGRESS') return;
    const target = questions[currentIndex];
    if (!target || target.selectedOptionLabel === null) return;

    const updated = questions.map((q, i) =>
      i === currentIndex ? { ...q, selectedOptionLabel: null } : q
    );
    set({ questions: updated, saveState: 'saving' });

    try {
      await sessionRepo.updateAnswer(target.answerId, {
        selectedOptionLabel: null,
        timeSpentSeconds: target.timeSpentSeconds,
        answeredAt: null,
      });
      set({ saveState: 'saved' });
    } catch {
      set({ saveState: 'error' });
      toast.error('Gagal mengosongkan jawaban');
    }
  },

  toggleFlag: async () => {
    const { questions, currentIndex, session } = get();
    if (!session || session.status !== 'IN_PROGRESS') return;
    const target = questions[currentIndex];
    if (!target) return;

    const nextFlag = !target.isFlagged;
    const updated = questions.map((q, i) =>
      i === currentIndex ? { ...q, isFlagged: nextFlag } : q
    );
    set({ questions: updated, saveState: 'saving' });

    try {
      await sessionRepo.updateAnswer(target.answerId, {
        isFlagged: nextFlag,
        timeSpentSeconds: target.timeSpentSeconds,
      });
      set({ saveState: 'saved' });
    } catch {
      set({ saveState: 'error' });
      toast.error('Gagal memperbarui tanda ragu-ragu');
    }
  },

  pauseExam: async () => {
    const { session, remainingSeconds, questions, currentIndex, isPaused } = get();
    if (!session || !session.allowPause || isPaused) return;
    const now = Date.now();
    const activeQ = questions[currentIndex];
    set({ isPaused: true, lastTickAt: now, lastPersistedRemaining: remainingSeconds });
    try {
      await Promise.all([
        sessionRepo.updateSession(session.id, {
          isPaused: true,
          remainingSeconds,
          lastTickAt: now,
        }),
        activeQ
          ? sessionRepo.updateAnswer(activeQ.answerId, {
              timeSpentSeconds: activeQ.timeSpentSeconds,
            })
          : Promise.resolve(),
      ]);
      toast.info('Ujian dijeda', 'Timer dihentikan sementara. Klik Lanjutkan saat kamu siap kembali.');
    } catch {
      // ignore
    }
  },

  resumeExam: async () => {
    const { session, isPaused } = get();
    if (!session || !isPaused) return;
    const now = Date.now();
    set({ isPaused: false, lastTickAt: now });
    try {
      await sessionRepo.updateSession(session.id, {
        isPaused: false,
        lastTickAt: now,
      });
    } catch {
      // ignore
    }
  },

  resetTickClock: () => {
    set({ lastTickAt: Date.now() });
  },

  tickTimer: async () => {
    const state = get();
    if (!state.session || state.session.status !== 'IN_PROGRESS' || state.submitting || state.isPaused) {
      return { autoSubmitted: false };
    }

    const now = Date.now();
    const elapsedSec = Math.floor((now - state.lastTickAt) / 1000);
    if (elapsedSec < 1) {
      return { autoSubmitted: false };
    }

    const actualUsed = Math.min(state.remainingSeconds, elapsedSec);
    const nextRemaining = Math.max(0, state.remainingSeconds - actualUsed);
    const nextLastTickAt = state.lastTickAt + elapsedSec * 1000;

    // Akumulasikan waktu pengerjaan pada soal yang sedang dibuka
    const nextQuestions = state.questions.map((q, i) =>
      i === state.currentIndex
        ? { ...q, timeSpentSeconds: q.timeSpentSeconds + actualUsed }
        : q
    );

    let warned5Min = state.warned5Min;
    let warned1Min = state.warned1Min;

    if (!warned5Min && nextRemaining <= 300 && nextRemaining > 60) {
      warned5Min = true;
      toast.warning('Waktu tinggal 5 menit', 'Periksa kembali soal yang belum dijawab atau ditandai ragu-ragu.');
    }
    if (!warned1Min && nextRemaining <= 60 && nextRemaining > 0) {
      warned1Min = true;
      toast.warning('Waktu kurang dari 1 menit!', 'Jawaban akan otomatis dikumpulkan saat timer mencapai 00:00:00.');
    }

    set({
      questions: nextQuestions,
      remainingSeconds: nextRemaining,
      lastTickAt: nextLastTickAt,
      warned5Min,
      warned1Min,
    });

    if (nextRemaining === 0) {
      const sessionId = state.session.id;
      await get().submitActiveSession(true);
      return { autoSubmitted: true, sessionId };
    }

    // Heartbeat ke IndexedDB setiap 5 detik (sisa waktu sesi + durasi soal aktif)
    if (state.lastPersistedRemaining - nextRemaining >= 5) {
      set({ lastPersistedRemaining: nextRemaining });
      const activeQ = nextQuestions[state.currentIndex];
      void sessionRepo.updateSession(state.session.id, {
        remainingSeconds: nextRemaining,
        lastTickAt: nextLastTickAt,
      });
      if (activeQ) {
        void sessionRepo.updateAnswer(activeQ.answerId, {
          timeSpentSeconds: activeQ.timeSpentSeconds,
        });
      }
    }

    return { autoSubmitted: false };
  },

  persistTimerNow: async () => {
    const { session, remainingSeconds, questions, currentIndex } = get();
    if (!session || session.status !== 'IN_PROGRESS') return;
    const now = Date.now();
    const activeQ = questions[currentIndex];
    try {
      await Promise.all([
        sessionRepo.updateSession(session.id, {
          remainingSeconds,
          lastTickAt: now,
        }),
        activeQ
          ? sessionRepo.updateAnswer(activeQ.answerId, {
              timeSpentSeconds: activeQ.timeSpentSeconds,
            })
          : Promise.resolve(),
      ]);
      set({ lastPersistedRemaining: remainingSeconds, lastTickAt: now });
    } catch {
      // Ignore unmount flush failures silently
    }
  },

  submitActiveSession: async (autoSubmitted = false) => {
    const { session, remainingSeconds, submitting, questions, currentIndex } = get();
    if (!session || submitting) return null;

    set({ submitting: true });
    try {
      // Pastikan durasi soal aktif terakhir tersimpan sebelum penilaian
      const activeQ = questions[currentIndex];
      if (activeQ) {
        await sessionRepo.updateAnswer(activeQ.answerId, {
          timeSpentSeconds: activeQ.timeSpentSeconds,
        });
      }

      const submitted = await submitExamSession(session.id, {
        overrideRemainingSeconds: autoSubmitted ? 0 : remainingSeconds,
      });
      set({
        session: null,
        questions: [],
        submitting: false,
      });
      if (autoSubmitted) {
        toast.warning('Waktu ujian habis', 'Jawaban kamu telah otomatis dikumpulkan dan dinilai.');
      } else {
        toast.success('Ujian berhasil dikumpulkan', 'Berikut ringkasan skor dan kelulusan kamu.');
      }
      return submitted;
    } catch (err) {
      set({ submitting: false });
      toast.error('Gagal mengumpulkan ujian', err instanceof Error ? err.message : 'Silakan coba lagi.');
      return null;
    }
  },

  reset: () =>
    set({
      session: null,
      questions: [],
      currentIndex: 0,
      remainingSeconds: 0,
      saveState: 'idle',
      loading: false,
      submitting: false,
      isPaused: false,
    }),
}));
