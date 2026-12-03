import type { Card, CardProgress } from '@/types';

/** 현재 레벨 카드의 이 비율을 익히면 승급 시험을 볼 수 있다 */
export const UNLOCK_RATIO = 0.8;
/** 승급 시험 문제 수 */
export const EXAM_SIZE = 20;
/** 승급 시험에서 이 비율 이상 맞히면 통과 */
export const EXAM_PASS_RATIO = 0.8;

export interface LevelOptions {
  /** 승급 시험을 통과해서 열어 둔 가장 높은 레벨. 한 번 열리면 다시 닫히지 않는다. */
  openedLevel: number;
  /** 조건과 상관없이 모든 레벨을 열어 둔다 */
  unlockAll: boolean;
}

export interface LevelStatus {
  /** 지금 열려 있는 가장 높은 레벨 */
  unlockedLevel: number;
  maxLevel: number;
  /** 열려 있는 레벨의 카드 */
  cards: Card[];
  /** 가장 높은 열린 레벨에서 익힌 카드 수 */
  mastered: number;
  /** 승급 시험을 보는 데 필요한 익힌 카드 수 */
  required: number;
  /** 다음 레벨로 가는 승급 시험을 볼 수 있는지 */
  examReady: boolean;
}

export function isMastered(progress: CardProgress | undefined): boolean {
  return progress?.mastered === true;
}

function countMastered(cards: Card[], progress: Record<string, CardProgress>): number {
  return cards.filter((card) => isMastered(progress[card.id])).length;
}

function maxLevelOf(allCards: Card[]): number {
  return Math.max(...allCards.map((card) => card.level));
}

function requiredFor(levelCards: Card[]): number {
  return Math.ceil(levelCards.length * UNLOCK_RATIO);
}

export function getLevelStatus(
  allCards: Card[],
  progress: Record<string, CardProgress>,
  { openedLevel, unlockAll }: LevelOptions,
): LevelStatus {
  const maxLevel = maxLevelOf(allCards);
  const unlockedLevel = unlockAll ? maxLevel : Math.min(maxLevel, Math.max(1, openedLevel));
  const current = allCards.filter((card) => card.level === unlockedLevel);
  const mastered = countMastered(current, progress);
  const required = requiredFor(current);

  return {
    unlockedLevel,
    maxLevel,
    cards: allCards.filter((card) => card.level <= unlockedLevel),
    mastered,
    required,
    examReady: unlockedLevel < maxLevel && mastered >= required,
  };
}

/**
 * 승급 시험이 생기기 전의 규칙(익힌 카드 수만으로 레벨이 열림)으로 계산한 레벨.
 * 예전 버전에서 이미 열어 둔 레벨을 잃지 않게, 저장된 값이 없을 때 한 번만 쓴다.
 */
export function levelByMastery(allCards: Card[], progress: CardProgress[]): number {
  const byId = Object.fromEntries(progress.map((item) => [item.cardId, item]));
  const maxLevel = maxLevelOf(allCards);
  let level = 1;
  while (level < maxLevel) {
    const current = allCards.filter((card) => card.level === level);
    if (countMastered(current, byId) < requiredFor(current)) break;
    level += 1;
  }
  return level;
}

/** 승급 시험 통과에 필요한 정답 수 */
export function examPassCount(total: number): number {
  return Math.ceil(total * EXAM_PASS_RATIO);
}

export function isExamPassed(correct: number, total: number): boolean {
  return total > 0 && correct >= examPassCount(total);
}
