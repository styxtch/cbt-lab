import { create } from 'zustand';

export type ThemeMode = 'light' | 'dark';
export type QuestionFontSize = 'normal' | 'large' | 'xlarge';

const THEME_KEY = 'cbt_lab_theme';
const FONT_KEY = 'cbt_lab_font_size';
const SHOW_Q_TIMER_KEY = 'cbt_lab_show_question_timer';
const HIDE_DEMO_KEY = 'cbt_lab_hide_demo_packages';

export const LIGHT_THEME_COLOR = '#F5F7FB';
export const DARK_THEME_COLOR = '#0B0D12';

function readStoredTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  const stored = window.localStorage.getItem(THEME_KEY);
  return stored === 'dark' ? 'dark' : 'light';
}

function readStoredFontSize(): QuestionFontSize {
  if (typeof window === 'undefined') return 'normal';
  const stored = window.localStorage.getItem(FONT_KEY);
  if (stored === 'large' || stored === 'xlarge') return stored;
  return 'normal';
}

function readStoredShowQuestionTimer(): boolean {
  if (typeof window === 'undefined') return true;
  const stored = window.localStorage.getItem(SHOW_Q_TIMER_KEY);
  if (stored === 'false') return false;
  return true;
}

function readStoredHideDemoPackages(): boolean {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem(HIDE_DEMO_KEY) === 'true';
}

export function applyThemeToDocument(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const isDark = theme === 'dark';
  const themeColor = isDark ? DARK_THEME_COLOR : LIGHT_THEME_COLOR;

  document.documentElement.classList.toggle('dark', isDark);
  document.documentElement.style.colorScheme = theme;

  let colorSchemeMeta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (!colorSchemeMeta) {
    colorSchemeMeta = document.createElement('meta');
    colorSchemeMeta.name = 'color-scheme';
    document.head.appendChild(colorSchemeMeta);
  }
  colorSchemeMeta.setAttribute('content', theme);

  let themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!themeMeta) {
    themeMeta = document.createElement('meta');
    themeMeta.name = 'theme-color';
    document.head.appendChild(themeMeta);
  }
  themeMeta.setAttribute('content', themeColor);

  const appleStatusMeta = document.querySelector<HTMLMetaElement>(
    'meta[name="apple-mobile-web-app-status-bar-style"]'
  );
  if (appleStatusMeta) {
    appleStatusMeta.setAttribute('content', isDark ? 'black' : 'default');
  }
}

interface PreferencesState {
  theme: ThemeMode;
  fontSize: QuestionFontSize;
  showQuestionTimer: boolean;
  hideDemoPackages: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setFontSize: (size: QuestionFontSize) => void;
  cycleFontSize: (direction: 'up' | 'down') => void;
  setShowQuestionTimer: (show: boolean) => void;
  setHideDemoPackages: (hide: boolean) => void;
  toggleHideDemoPackages: () => void;
}

const FONT_ORDER: QuestionFontSize[] = ['normal', 'large', 'xlarge'];

const initialTheme = readStoredTheme();
applyThemeToDocument(initialTheme);

export const usePreferencesStore = create<PreferencesState>((set, get) => ({
  theme: initialTheme,
  fontSize: readStoredFontSize(),
  showQuestionTimer: readStoredShowQuestionTimer(),
  hideDemoPackages: readStoredHideDemoPackages(),
  setTheme: (theme) => {
    window.localStorage.setItem(THEME_KEY, theme);
    applyThemeToDocument(theme);
    set({ theme });
  },
  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
    get().setTheme(next);
  },
  setFontSize: (fontSize) => {
    window.localStorage.setItem(FONT_KEY, fontSize);
    set({ fontSize });
  },
  cycleFontSize: (direction) => {
    const idx = FONT_ORDER.indexOf(get().fontSize);
    const nextIdx =
      direction === 'up'
        ? Math.min(FONT_ORDER.length - 1, idx + 1)
        : Math.max(0, idx - 1);
    get().setFontSize(FONT_ORDER[nextIdx]);
  },
  setShowQuestionTimer: (showQuestionTimer) => {
    window.localStorage.setItem(SHOW_Q_TIMER_KEY, String(showQuestionTimer));
    set({ showQuestionTimer });
  },
  setHideDemoPackages: (hideDemoPackages) => {
    window.localStorage.setItem(HIDE_DEMO_KEY, String(hideDemoPackages));
    set({ hideDemoPackages });
  },
  toggleHideDemoPackages: () => {
    get().setHideDemoPackages(!get().hideDemoPackages);
  },
}));
