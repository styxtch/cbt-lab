import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/database';
import type { ExamSession } from '../../db/types';
import { usePreferencesStore } from '../../stores/usePreferencesStore';
import { usePwaStore } from '../../stores/usePwaStore';
import { toast } from '../../stores/useToastStore';
import { confirmResumeSession, type ResumeExamRouteState } from '../../utils/confirmResumeSession';

export interface LandingState {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  isOnline: boolean;
  hasInstallPrompt: boolean;
  demoModalOpen: boolean;
  openDemoModal: () => void;
  closeDemoModal: () => void;
  isReturningUser: boolean;
  activeSession: ExamSession | null;
  goToDashboard: () => void;
  handleInstall: () => Promise<void>;
  handleResumeActive: () => Promise<void>;
}

export function useLandingState(): LandingState {
  const navigate = useNavigate();
  const theme = usePreferencesStore((s) => s.theme);
  const toggleTheme = usePreferencesStore((s) => s.toggleTheme);
  const isOnline = usePwaStore((s) => s.isOnline);
  const installPrompt = usePwaStore((s) => s.installPrompt);
  const triggerInstall = usePwaStore((s) => s.triggerInstall);

  const [demoModalOpen, setDemoModalOpen] = useState(false);

  const localStatus = useLiveQuery(async () => {
    const [packageCount, completedCount, activeSessions] = await Promise.all([
      db.packages.count(),
      db.sessions.where('status').equals('SUBMITTED').count(),
      db.sessions.where('status').equals('IN_PROGRESS').toArray(),
    ]);
    const activeSession = activeSessions.sort((a, b) => b.startedAt - a.startedAt)[0] ?? null;
    return {
      hasLocalData: packageCount > 0 || completedCount > 0,
      packageCount,
      completedCount,
      activeSession,
    };
  }, []);

  const isReturningUser = localStatus?.hasLocalData ?? false;
  const activeSession = localStatus?.activeSession ?? null;

  const handleInstall = async () => {
    const res = await triggerInstall();
    if (res === 'dismissed') {
      toast.info(
        'Instalasi dibatalkan',
        'Kamu bisa meng-install CBT Lab kapan saja lewat menu Pengaturan.'
      );
    }
  };

  const handleResumeActive = async () => {
    if (!activeSession) return;
    const confirmed = await confirmResumeSession(activeSession);
    if (!confirmed) return;
    const state: ResumeExamRouteState = {
      showCountdown: true,
      countdownMode: 'RESUME',
      autoResumeAfterCountdown: true,
    };
    navigate(`/exam/${activeSession.id}`, { state });
  };

  return {
    theme,
    toggleTheme,
    isOnline,
    hasInstallPrompt: Boolean(installPrompt),
    demoModalOpen,
    openDemoModal: () => setDemoModalOpen(true),
    closeDemoModal: () => setDemoModalOpen(false),
    isReturningUser,
    activeSession,
    goToDashboard: () => navigate('/dashboard'),
    handleInstall,
    handleResumeActive,
  };
}
