import { useMemo } from 'react';
import { useAppData } from '@/context/AppDataContext';
import { bestStreak, calcStreak, toDateString } from '@/lib/date';
import { countDue } from '@/lib/study';
import { useLevel } from './useLevel';

/** 홈 화면 숫자: 오늘 복습할 개수, 오늘 학습량/목표, 연속 학습일(현재·최고), 배운 카드 수 */
export function useStats() {
  const { progress, daily, settings } = useAppData();
  const { cards } = useLevel();
  const today = toDateString();

  return useMemo(
    () => ({
      dueCount: countDue(cards, progress, today),
      todayCount: daily[today] ?? 0,
      dailyGoal: settings.dailyGoal,
      streak: calcStreak(daily, today),
      bestStreak: bestStreak(daily),
      learnedCount: cards.filter((card) => progress[card.id] !== undefined).length,
      totalCount: cards.length,
    }),
    [cards, progress, daily, settings.dailyGoal, today],
  );
}
