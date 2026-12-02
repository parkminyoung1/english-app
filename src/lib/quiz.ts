import type { Card } from '@/types';

export const QUIZ_TYPE = {
  MEANING: 'meaning',
  LISTENING: 'listening',
  ORDER: 'order',
} as const;
export type QuizType = (typeof QUIZ_TYPE)[keyof typeof QUIZ_TYPE];

export const QUIZ_TYPE_LABEL: Record<QuizType, string> = {
  meaning: '뜻 고르기',
  listening: '듣고 고르기',
  order: '단어 순서 맞추기',
};

export const QUESTIONS_PER_ROUND = 10;
const CHOICE_COUNT = 4;

export type Rng = () => number;

export interface ChoiceQuestion {
  target: Card;
  choices: Card[];
}

export interface OrderQuestion {
  target: Card;
  /** 섞인 단어 조각 */
  tokens: string[];
  answer: string[];
}

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** 정답 1개 + 뜻이 겹치지 않는 오답 3개 */
export function buildChoiceQuestion(target: Card, pool: Card[], rng: Rng = Math.random): ChoiceQuestion {
  const usedMeanings = new Set([target.ko]);
  const distractors: Card[] = [];
  for (const candidate of shuffle(pool, rng)) {
    if (distractors.length === CHOICE_COUNT - 1) break;
    if (candidate.id === target.id || usedMeanings.has(candidate.ko)) continue;
    usedMeanings.add(candidate.ko);
    distractors.push(candidate);
  }
  return { target, choices: shuffle([target, ...distractors], rng) };
}

export function buildChoiceQuestions(
  pool: Card[],
  count: number = QUESTIONS_PER_ROUND,
  rng: Rng = Math.random,
): ChoiceQuestion[] {
  return shuffle(pool, rng)
    .slice(0, count)
    .map((target) => buildChoiceQuestion(target, pool, rng));
}

export function buildOrderQuestion(target: Card, rng: Rng = Math.random): OrderQuestion {
  const answer = target.en.split(' ');
  let tokens = shuffle(answer, rng);
  // 섞었는데 원래 순서 그대로면 한 칸 돌려서 문제로 만든다
  if (answer.length > 1 && isOrderCorrect(tokens, answer)) {
    tokens = [...tokens.slice(1), tokens[0]];
  }
  return { target, tokens, answer };
}

export function buildOrderQuestions(
  pool: Card[],
  count: number = QUESTIONS_PER_ROUND,
  rng: Rng = Math.random,
): OrderQuestion[] {
  return shuffle(pool, rng)
    .slice(0, count)
    .map((target) => buildOrderQuestion(target, rng));
}

export function isOrderCorrect(picked: readonly string[], answer: readonly string[]): boolean {
  return picked.join(' ') === answer.join(' ');
}
