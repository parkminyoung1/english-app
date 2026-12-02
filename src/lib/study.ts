import type { Card, CardProgress } from '@/types';
import { isDue } from './sm2';

export const NEW_CARDS_PER_SESSION = 10;

/**
 * 학습 순서: 복습일이 지난 카드(오래된 순) → 아직 안 배운 새 카드(최대 newLimit장)
 */
export function buildStudyQueue(
  cards: Card[],
  progress: Record<string, CardProgress>,
  today: string,
  newLimit: number = NEW_CARDS_PER_SESSION,
): Card[] {
  const due = cards
    .filter((card) => {
      const state = progress[card.id];
      return state !== undefined && isDue(state, today);
    })
    .sort((a, b) => progress[a.id].dueDate.localeCompare(progress[b.id].dueDate));
  const fresh = cards.filter((card) => progress[card.id] === undefined).slice(0, newLimit);
  return [...due, ...fresh];
}

export function countDue(
  cards: Card[],
  progress: Record<string, CardProgress>,
  today: string,
): number {
  return cards.filter((card) => {
    const state = progress[card.id];
    return state !== undefined && isDue(state, today);
  }).length;
}

/** 마지막에 '몰라요'로 답해서 아직 통과하지 못한 카드 (복습 횟수가 0으로 돌아간 카드) */
export function listUnknown(cards: Card[], progress: Record<string, CardProgress>): Card[] {
  return cards.filter((card) => progress[card.id]?.repetitions === 0);
}
