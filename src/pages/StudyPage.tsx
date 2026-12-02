import { useMemo, useState } from 'react';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import { StudySession } from '@/components/flashcard/StudySession';
import { useLevel } from '@/hooks/useLevel';
import { CARD_KIND_LABEL } from '@/types';
import type { CardKind } from '@/types';
import {
  ALL_LEVELS,
  CATEGORY_FILTER_OPTIONS,
  levelFilterOptions,
  matchesCategory,
  matchesLevel,
} from './categoryFilter';
import type { CategoryFilter, LevelFilter } from './categoryFilter';

const KIND_OPTIONS: { value: CardKind; label: string }[] = [
  { value: 'word', label: CARD_KIND_LABEL.word },
  { value: 'sentence', label: CARD_KIND_LABEL.sentence },
];

export function StudyPage() {
  const { cards: unlockedCards, unlockedLevel } = useLevel();
  const [kind, setKind] = useState<CardKind>('word');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [level, setLevel] = useState<LevelFilter>(ALL_LEVELS);

  const cards = useMemo(
    () =>
      unlockedCards.filter(
        (card) => card.kind === kind && matchesCategory(card, category) && matchesLevel(card, level),
      ),
    [unlockedCards, kind, category, level],
  );

  return (
    <>
      <h1>플래시카드</h1>
      <SegmentedControl label="학습 모드" options={KIND_OPTIONS} value={kind} onChange={setKind} />
      <SegmentedControl
        label="분야"
        options={CATEGORY_FILTER_OPTIONS}
        value={category}
        onChange={setCategory}
      />
      {unlockedLevel > 1 && (
        <SegmentedControl
          label="레벨"
          options={levelFilterOptions(unlockedLevel)}
          value={level}
          onChange={setLevel}
        />
      )}
      {/* 학습 도중 레벨이 열려도 보던 묶음이 끊기지 않게 key에 열린 레벨은 넣지 않는다 */}
      <StudySession key={`${kind}-${category}-${level}`} cards={cards} />
    </>
  );
}
