import type { Card, CardProgress } from '@/types';

/** 복습 간격이 이 날수 이상이면 '익힌 카드'로 본다 */
export const MASTERED_INTERVAL_DAYS = 6;
/** 현재 레벨 카드의 이 비율을 익히면 다음 레벨이 열린다 */
export const UNLOCK_RATIO = 0.8;

export interface LevelStatus {
  /** 지금 열려 있는 가장 높은 레벨 */
  unlockedLevel: number;
  maxLevel: number;
  /** 열려 있는 레벨의 카드 */
  cards: Card[];
  /** 가장 높은 열린 레벨에서 익힌 카드 수 */
  mastered: number;
  /** 다음 레벨을 여는 데 필요한 익힌 카드 수 */
  required: number;
}

export function isMastered(progress: CardProgress | undefined): boolean {
  return progress !== undefined && progress.intervalDays >= MASTERED_INTERVAL_DAYS;
}

function countMastered(cards: Card[], progress: Record<string, CardProgress>): number {
  return cards.filter((card) => isMastered(progress[card.id])).length;
}

export function getLevelStatus(
  allCards: Card[],
  progress: Record<string, CardProgress>,
  unlockAll: boolean,
): LevelStatus {
  const maxLevel = Math.max(...allCards.map((card) => card.level));
  const ofLevel = (level: number) => allCards.filter((card) => card.level === level);
  const requiredFor = (level: number) => Math.ceil(ofLevel(level).length * UNLOCK_RATIO);

  let unlockedLevel = 1;
  while (
    unlockedLevel < maxLevel &&
    (unlockAll || countMastered(ofLevel(unlockedLevel), progress) >= requiredFor(unlockedLevel))
  ) {
    unlockedLevel += 1;
  }

  return {
    unlockedLevel,
    maxLevel,
    cards: allCards.filter((card) => card.level <= unlockedLevel),
    mastered: countMastered(ofLevel(unlockedLevel), progress),
    required: requiredFor(unlockedLevel),
  };
}
