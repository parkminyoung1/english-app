import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { loadSnapshot, replaceAll, saveReview, saveSettings } from '@/lib/db';
import type { Snapshot } from '@/lib/db';
import { toDateString } from '@/lib/date';
import { GRADE, review } from '@/lib/sm2';
import type { Grade } from '@/lib/sm2';
import { DEFAULT_SETTINGS } from '@/types';
import type { CardProgress, Settings } from '@/types';

interface AppState {
  progress: Record<string, CardProgress>;
  daily: Record<string, number>;
  settings: Settings;
}

interface AppData extends AppState {
  ready: boolean;
  error: string | null;
  gradeCard: (cardId: string, grade: Grade) => Promise<void>;
  updateSettings: (patch: Partial<Settings>) => Promise<void>;
  exportSnapshot: () => Snapshot;
  importSnapshot: (snapshot: Snapshot) => Promise<void>;
}

const EMPTY_STATE: AppState = { progress: {}, daily: {}, settings: DEFAULT_SETTINGS };
const SAVE_ERROR = '저장하지 못했습니다. 브라우저 저장 공간을 확인해 주세요.';
const LOAD_ERROR = '저장된 진도를 불러오지 못했습니다.';

const AppDataContext = createContext<AppData | null>(null);

function toState(snapshot: Snapshot): AppState {
  return {
    progress: Object.fromEntries(snapshot.progress.map((item) => [item.cardId, item])),
    daily: Object.fromEntries(snapshot.daily.map((item) => [item.date, item.count])),
    settings: snapshot.settings,
  };
}

function toSnapshot(state: AppState): Snapshot {
  return {
    progress: Object.values(state.progress),
    daily: Object.entries(state.daily).map(([date, count]) => ({ date, count })),
    settings: state.settings,
  };
}

interface AppDataProviderProps {
  children: ReactNode;
}

export function AppDataProvider({ children }: AppDataProviderProps) {
  const [state, setState] = useState<AppState>(EMPTY_STATE);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadSnapshot()
      .then((snapshot) => {
        if (!cancelled) setState(toState(snapshot));
      })
      .catch(() => {
        if (!cancelled) setError(LOAD_ERROR);
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const gradeCard = useCallback(
    async (cardId: string, grade: Grade) => {
      const today = toDateString();
      const next = review(cardId, state.progress[cardId], grade, today);
      // '몰라요'는 오늘 다시 나오므로, 통과(헷갈려요·알아요)했을 때만 오늘 학습량에 더한다
      const counted = grade !== GRADE.AGAIN;
      try {
        await saveReview(next, counted ? today : undefined);
        setError(null);
      } catch {
        setError(SAVE_ERROR);
        return;
      }
      setState((prev) => ({
        ...prev,
        progress: { ...prev.progress, [cardId]: next },
        daily: counted ? { ...prev.daily, [today]: (prev.daily[today] ?? 0) + 1 } : prev.daily,
      }));
    },
    [state.progress],
  );

  const updateSettings = useCallback(
    async (patch: Partial<Settings>) => {
      const next = { ...state.settings, ...patch };
      setState((prev) => ({ ...prev, settings: next }));
      try {
        await saveSettings(next);
        setError(null);
      } catch {
        setError(SAVE_ERROR);
      }
    },
    [state.settings],
  );

  const exportSnapshot = useCallback(() => toSnapshot(state), [state]);

  const importSnapshot = useCallback(async (snapshot: Snapshot) => {
    await replaceAll(snapshot);
    setState(toState(snapshot));
    setError(null);
  }, []);

  const value = useMemo<AppData>(
    () => ({ ...state, ready, error, gradeCard, updateSettings, exportSnapshot, importSnapshot }),
    [state, ready, error, gradeCard, updateSettings, exportSnapshot, importSnapshot],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppData {
  const value = useContext(AppDataContext);
  if (value === null) {
    throw new Error('AppDataProvider 안에서만 사용할 수 있습니다.');
  }
  return value;
}
