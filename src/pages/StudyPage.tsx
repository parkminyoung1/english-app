import { useMemo, useState } from 'react';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import { SelectField } from '@/components/common/SelectField';
import { StudySession } from '@/components/flashcard/StudySession';
import { useLevel } from '@/hooks/useLevel';
import { CARD_KIND_LABEL } from '@/types';
import type { CardKind } from '@/types';
import {
  CATEGORY_FILTER_OPTIONS,
  defaultLevelFilter,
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
  /** 직접 고른 레벨. 고르기 전에는 열려 있는 가장 높은 레벨을 본다. */
  const [pickedLevel, setPickedLevel] = useState<LevelFilter | null>(null);
  const level = pickedLevel ?? defaultLevelFilter(unlockedLevel);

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
        <SelectField
          id="level-filter"
          label="레벨"
          options={levelFilterOptions(unlockedLevel)}
          value={level}
          onChange={setPickedLevel}
        />
      )}
      {/* 고른 조건이 바뀌면 새 묶음으로 다시 시작한다 */}
      <StudySession key={`${kind}-${category}-${level}`} cards={cards} />
    </>
  );
}
