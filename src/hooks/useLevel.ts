import { useMemo } from 'react';
import { useAppData } from '@/context/AppDataContext';
import { ALL_CARDS } from '@/data';
import { getLevelStatus } from '@/lib/level';

/** 지금 열린 레벨과 그 레벨까지의 카드 */
export function useLevel() {
  const { progress, settings } = useAppData();
  return useMemo(
    () =>
      getLevelStatus(ALL_CARDS, progress, {
        openedLevel: settings.openedLevel,
        unlockAll: settings.unlockAllLevels,
      }),
    [progress, settings.openedLevel, settings.unlockAllLevels],
  );
}
