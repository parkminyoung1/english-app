import { useMemo } from 'react';
import { useAppData } from '@/context/AppDataContext';
import { buildMissions } from '@/lib/mission';
import { useLevel } from './useLevel';

/** 열린 레벨의 미션 목록과 도장(완료) 현황 */
export function useMissions() {
  const { settings } = useAppData();
  const { cards } = useLevel();

  return useMemo(() => {
    const missions = buildMissions(cards);
    const completed = new Set(settings.completedMissions);
    return {
      missions,
      completed,
      completedCount: missions.filter((mission) => completed.has(mission.id)).length,
    };
  }, [cards, settings.completedMissions]);
}
