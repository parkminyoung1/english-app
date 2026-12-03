import { ALL_CARDS } from '@/data';
import { DEFAULT_SETTINGS } from '@/types';
import type { CardProgress, Settings } from '@/types';
import { levelByMastery } from './level';

/**
 * 저장돼 있던 설정에 빠진 값을 채운다.
 * 승급 시험이 생기기 전에 저장한 설정에는 열린 레벨이 없으므로, 그때 규칙으로 열려 있던 레벨을 넣는다.
 */
export function normalizeSettings(
  stored: Partial<Settings> | undefined,
  progress: CardProgress[],
): Settings {
  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    openedLevel: stored?.openedLevel ?? levelByMastery(ALL_CARDS, progress),
  };
}
