import { CATEGORY_LABEL } from '@/types';
import type { Card, Category } from '@/types';

export type CategoryFilter = Category | 'all';

export const CATEGORY_FILTER_OPTIONS: { value: CategoryFilter; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'travel', label: CATEGORY_LABEL.travel },
  { value: 'business', label: CATEGORY_LABEL.business },
];

export function matchesCategory(card: Card, filter: CategoryFilter): boolean {
  return filter === 'all' || card.category === filter;
}

/** 'all' 또는 레벨 숫자를 글자로 바꾼 값 ('1', '2', …) */
export type LevelFilter = string;
export const ALL_LEVELS: LevelFilter = 'all';

export function levelFilterOptions(unlockedLevel: number): { value: LevelFilter; label: string }[] {
  const levels = Array.from({ length: unlockedLevel }, (_, index) => index + 1);
  return [
    { value: ALL_LEVELS, label: '전체 레벨' },
    ...levels.map((level) => ({ value: String(level), label: `레벨 ${level}` })),
  ];
}

/** 따로 고르지 않았을 때는 열려 있는 가장 높은 레벨을 본다 */
export function defaultLevelFilter(unlockedLevel: number): LevelFilter {
  return String(unlockedLevel);
}

export function matchesLevel(card: Card, filter: LevelFilter): boolean {
  return filter === ALL_LEVELS || String(card.level) === filter;
}
