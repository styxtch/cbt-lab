import { create } from 'zustand';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface PwaState {
  isOnline: boolean;
  isInstalled: boolean;
  installPrompt: BeforeInstallPromptEvent | null;
  needRefresh: boolean;
  setOnline: (online: boolean) => void;
  setInstalled: (installed: boolean) => void;
  setInstallPrompt: (event: BeforeInstallPromptEvent | null) => void;
  setNeedRefresh: (needRefresh: boolean) => void;
  triggerInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
}

const initialStandalone =
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true);

export const usePwaStore = create<PwaState>((set, get) => ({
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  isInstalled: initialStandalone,
  installPrompt: null,
  needRefresh: false,
  setOnline: (isOnline) => set({ isOnline }),
  setInstalled: (isInstalled) => set({ isInstalled }),
  setInstallPrompt: (installPrompt) => set({ installPrompt }),
  setNeedRefresh: (needRefresh) => set({ needRefresh }),
  triggerInstall: async () => {
    const promptEvent = get().installPrompt;
    if (!promptEvent) return 'unavailable';
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === 'accepted') {
      set({ installPrompt: null, isInstalled: true });
    }
    return outcome;
  },
}));
