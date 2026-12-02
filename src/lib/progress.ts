import type { CardProgress } from '@/types';

/** 예전 버전이 저장한 진도. '익힌 카드' 표시와 답한 시각이 없을 수 있다. */
export type StoredProgress = Omit<CardProgress, 'mastered' | 'updatedAt'> &
  Partial<Pick<CardProgress, 'mastered' | 'updatedAt'>>;

/** 예전에는 복습 간격이 이 날수 이상이면 익힌 카드로 봤다 */
const LEGACY_MASTERED_INTERVAL_DAYS = 6;

/** 예전에 저장된 진도에 빠진 값을 채운다 */
export function normalizeProgress(item: StoredProgress): CardProgress {
  return {
    ...item,
    mastered: item.mastered ?? item.intervalDays >= LEGACY_MASTERED_INTERVAL_DAYS,
    updatedAt: item.updatedAt ?? `${item.lastReviewed}T00:00:00.000Z`,
  };
}
