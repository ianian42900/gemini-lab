import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { CHAPTERS, type ChapterId } from '../config/curriculum';
import type { LabConfigs, PersistedLabState, RunMode, ThemeMode } from '../types/state';
import {
  createDefaultState,
  loadPersistedState,
  loadSessionApiKey,
  loadSessionRunMode,
  savePersistedState,
  saveSessionApiKey,
  saveSessionRunMode,
} from './storage';

interface AppStoreValue {
  state: PersistedLabState;
  theme: ThemeMode;
  apiKey: string;
  hasApiKey: boolean;
  runMode: RunMode;
  completedCount: number;
  totalChapters: number;
  progressPercent: number;
  toggleTheme: () => void;
  setLastVisitedRoute: (route: string) => void;
  toggleChapterComplete: (chapterId: ChapterId) => void;
  setChapterNote: (chapterId: ChapterId, note: string) => void;
  updateLabConfig: <K extends keyof LabConfigs>(key: K, value: LabConfigs[K]) => void;
  setApiKey: (key: string, switchToLive?: boolean) => void;
  clearApiKey: () => void;
  setRunMode: (mode: RunMode) => void;
  importPersistedState: (next: PersistedLabState) => void;
  resetProgress: () => void;
}

const AppStoreContext = createContext<AppStoreValue | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedLabState>(() => loadPersistedState());
  const [apiKey, setApiKeyState] = useState<string>(() => loadSessionApiKey());
  const [runMode, setRunModeState] = useState<RunMode>(() =>
    loadSessionRunMode(loadSessionApiKey().trim().length > 0)
  );

  // Persist local state whenever it updates
  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  // Apply theme attribute to root element
  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
  }, [state.theme]);

  // Ensure live mode automatically falls back to mock if key disappears
  useEffect(() => {
    if (!apiKey.trim() && runMode === 'live') {
      setRunModeState('mock');
      saveSessionRunMode('mock');
    }
  }, [apiKey, runMode]);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const setLastVisitedRoute = useCallback((route: string) => {
    setState((prev) => {
      if (prev.lastVisitedRoute === route) return prev;
      return {
        ...prev,
        lastVisitedRoute: route,
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const toggleChapterComplete = useCallback((chapterId: ChapterId) => {
    setState((prev) => ({
      ...prev,
      completedChapters: {
        ...prev.completedChapters,
        [chapterId]: !prev.completedChapters[chapterId],
      },
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const setChapterNote = useCallback((chapterId: ChapterId, note: string) => {
    setState((prev) => {
      if (prev.chapterNotes[chapterId] === note) return prev;
      return {
        ...prev,
        chapterNotes: {
          ...prev.chapterNotes,
          [chapterId]: note,
        },
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const updateLabConfig = useCallback(
    <K extends keyof LabConfigs>(key: K, value: LabConfigs[K]) => {
      setState((prev) => ({
        ...prev,
        labConfigs: {
          ...prev.labConfigs,
          [key]: value,
        },
        updatedAt: new Date().toISOString(),
      }));
    },
    []
  );

  const setApiKey = useCallback((key: string, switchToLive = true) => {
    const trimmed = key.trim();
    saveSessionApiKey(trimmed);
    setApiKeyState(trimmed);
    if (trimmed && switchToLive) {
      setRunModeState('live');
      saveSessionRunMode('live');
    } else if (!trimmed) {
      setRunModeState('mock');
      saveSessionRunMode('mock');
    }
  }, []);

  const clearApiKey = useCallback(() => {
    saveSessionApiKey('');
    setApiKeyState('');
    setRunModeState('mock');
    saveSessionRunMode('mock');
  }, []);

  const setRunMode = useCallback(
    (mode: RunMode) => {
      if (mode === 'live' && !apiKey.trim()) {
        return;
      }
      setRunModeState(mode);
      saveSessionRunMode(mode);
    },
    [apiKey]
  );

  const importPersistedState = useCallback((next: PersistedLabState) => {
    setState({
      ...next,
      updatedAt: new Date().toISOString(),
    });
  }, []);

  const resetProgress = useCallback(() => {
    const fresh = createDefaultState();
    setState((prev) => ({
      ...fresh,
      theme: prev.theme,
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const totalChapters = CHAPTERS.length;
  const completedCount = useMemo(
    () => CHAPTERS.filter((ch) => state.completedChapters[ch.id]).length,
    [state.completedChapters]
  );
  const progressPercent = Math.round((completedCount / totalChapters) * 100);
  const hasApiKey = apiKey.trim().length > 0;

  const value = useMemo<AppStoreValue>(
    () => ({
      state,
      theme: state.theme,
      apiKey,
      hasApiKey,
      runMode,
      completedCount,
      totalChapters,
      progressPercent,
      toggleTheme,
      setLastVisitedRoute,
      toggleChapterComplete,
      setChapterNote,
      updateLabConfig,
      setApiKey,
      clearApiKey,
      setRunMode,
      importPersistedState,
      resetProgress,
    }),
    [
      state,
      apiKey,
      hasApiKey,
      runMode,
      completedCount,
      totalChapters,
      progressPercent,
      toggleTheme,
      setLastVisitedRoute,
      toggleChapterComplete,
      setChapterNote,
      updateLabConfig,
      setApiKey,
      clearApiKey,
      setRunMode,
      importPersistedState,
      resetProgress,
    ]
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

export function useAppStore(): AppStoreValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error('useAppStore 必須在 AppStoreProvider 內使用。');
  }
  return ctx;
}
