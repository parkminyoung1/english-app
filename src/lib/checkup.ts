import type { Card } from '@/types';
import type { MissionQuestion } from './mission';
import { buildChoiceQuestion, buildOrderQuestion, shuffle } from './quiz';
import type { Rng } from './quiz';

/** 익힌 카드 확인에서 고를 수 있는 문제 수 */
export const CHECK_SIZES = [10, 20] as const;

/**
 * 익힌 카드에서 무작위로 뽑아 확인 문제를 만든다.
 * 단어는 뜻 고르기, 문장은 단어 순서 맞추기. 익힌 카드가 모자라면 있는 만큼만 낸다.
 */
export function buildCheckQuestions(
  mastered: Card[],
  wordPool: Card[],
  count: number,
  rng: Rng = Math.random,
): MissionQuestion[] {
  return shuffle(mastered, rng)
    .slice(0, count)
    .map(
      (card): MissionQuestion =>
        card.kind === 'word'
          ? { kind: 'choice', question: buildChoiceQuestion(card, wordPool, rng) }
          : { kind: 'order', question: buildOrderQuestion(card, rng) },
    );
}
