import type { CardProgress } from '@/types';
import { addDays } from './date';

export const GRADE = {
  AGAIN: 'again',
  HARD: 'hard',
  GOOD: 'good',
} as const;
export type Grade = (typeof GRADE)[keyof typeof GRADE];

export const GRADE_LABEL: Record<Grade, string> = {
  again: '몰라요',
  hard: '헷갈려요',
  good: '알아요',
};

/** 3단계 평가를 SM-2 품질 점수(0~5)로 옮긴 값 */
const QUALITY: Record<Grade, number> = { again: 2, hard: 3, good: 5 };

const INITIAL_EASE = 2.5;
const MIN_EASE = 1.3;
const FIRST_INTERVAL = 1;
const SECOND_INTERVAL_GOOD = 6;
const SECOND_INTERVAL_HARD = 3;
const HARD_MULTIPLIER = 1.2;

function nextEase(ease: number, quality: number): number {
  const gap = 5 - quality;
  return Math.max(MIN_EASE, ease + (0.1 - gap * (0.08 + gap * 0.02)));
}

function nextInterval(prev: CardProgress | undefined, grade: Grade, ease: number): number {
  const repetitions = prev?.repetitions ?? 0;
  if (repetitions === 0) return FIRST_INTERVAL;
  if (repetitions === 1) return grade === GRADE.HARD ? SECOND_INTERVAL_HARD : SECOND_INTERVAL_GOOD;
  const multiplier = grade === GRADE.HARD ? HARD_MULTIPLIER : ease;
  return Math.max(FIRST_INTERVAL, Math.round((prev?.intervalDays ?? FIRST_INTERVAL) * multiplier));
}

/**
 * SM-2 한 번 복습 처리.
 * - 몰라요: 처음부터 다시, 오늘 다시 나옴
 * - 헷갈려요: 간격을 조금만 늘림
 * - 알아요: 1일 → 6일 → 이후 (간격 × 용이도). 익힌 카드가 된다.
 * 익힌 카드 표시는 '알아요'로 답했을 때만 켜진다.
 */
export function review(
  cardId: string,
  prev: CardProgress | undefined,
  grade: Grade,
  today: string,
  now: string = new Date().toISOString(),
): CardProgress {
  const easeFactor = nextEase(prev?.easeFactor ?? INITIAL_EASE, QUALITY[grade]);

  if (grade === GRADE.AGAIN) {
    return {
      cardId,
      repetitions: 0,
      intervalDays: 0,
      easeFactor,
      dueDate: today,
      lastReviewed: today,
      mastered: false,
      updatedAt: now,
    };
  }

  const intervalDays = nextInterval(prev, grade, easeFactor);
  return {
    cardId,
    repetitions: (prev?.repetitions ?? 0) + 1,
    intervalDays,
    easeFactor,
    dueDate: addDays(today, intervalDays),
    lastReviewed: today,
    mastered: grade === GRADE.GOOD,
    updatedAt: now,
  };
}

export function isDue(progress: CardProgress, today: string): boolean {
  return progress.dueDate <= today;
}
