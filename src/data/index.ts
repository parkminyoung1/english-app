import { SITUATION_LABEL } from '@/types';
import type { Card, Category, Situation } from '@/types';
import level2SentencesBusiness from './level2-sentences-business.json';
import level2SentencesTravel from './level2-sentences-travel.json';
import level2WordsBusiness from './level2-words-business.json';
import level2WordsTravel from './level2-words-travel.json';
import level3SentencesBusiness from './level3-sentences-business.json';
import level3SentencesTravel from './level3-sentences-travel.json';
import level3WordsBusiness from './level3-words-business.json';
import level3WordsTravel from './level3-words-travel.json';
import level4SentencesBusiness from './level4-sentences-business.json';
import level4SentencesTravel from './level4-sentences-travel.json';
import level4WordsBusiness from './level4-words-business.json';
import level4WordsTravel from './level4-words-travel.json';
import sentencesBusiness from './sentences-business.json';
import sentencesTravel from './sentences-travel.json';
import tips from './tips.json';
import wordsBusiness from './words-business.json';
import wordsTravel from './words-travel.json';

interface WordEntry {
  id: string;
  en: string;
  ko: string;
  example: string;
  exampleKo: string;
}

interface SentenceGroup {
  situation: string;
  items: { id: string; en: string; ko: string }[];
}

function isSituation(value: string): value is Situation {
  return value in SITUATION_LABEL;
}

function toWordCards(entries: WordEntry[], category: Category, level: number): Card[] {
  return entries.map((entry): Card => ({ ...entry, kind: 'word', category, level }));
}

function toSentenceCards(groups: SentenceGroup[], category: Category, level: number): Card[] {
  return groups.flatMap((group) => {
    const { situation } = group;
    if (!isSituation(situation)) {
      throw new Error(`알 수 없는 상황 값입니다: ${situation}`);
    }
    return group.items.map(
      (item): Card => ({ ...item, kind: 'sentence', category, level, situation }),
    );
  });
}

/** 레벨 순서대로 들어 있다. 새 레벨은 아래에 같은 모양으로 이어 붙이면 된다. */
/** 카드 id → 원어민 팁. 팁이 있는 카드만 들어 있다. */
export const CARD_TIPS: Record<string, string> = tips;

function withTip(card: Card): Card {
  const tip = CARD_TIPS[card.id];
  return tip ? { ...card, tip } : card;
}

export const ALL_CARDS: Card[] = [
  ...toWordCards(wordsTravel, 'travel', 1),
  ...toWordCards(wordsBusiness, 'business', 1),
  ...toSentenceCards(sentencesTravel, 'travel', 1),
  ...toSentenceCards(sentencesBusiness, 'business', 1),
  ...toWordCards(level2WordsTravel, 'travel', 2),
  ...toWordCards(level2WordsBusiness, 'business', 2),
  ...toSentenceCards(level2SentencesTravel, 'travel', 2),
  ...toSentenceCards(level2SentencesBusiness, 'business', 2),
  ...toWordCards(level3WordsTravel, 'travel', 3),
  ...toWordCards(level3WordsBusiness, 'business', 3),
  ...toSentenceCards(level3SentencesTravel, 'travel', 3),
  ...toSentenceCards(level3SentencesBusiness, 'business', 3),
  ...toWordCards(level4WordsTravel, 'travel', 4),
  ...toWordCards(level4WordsBusiness, 'business', 4),
  ...toSentenceCards(level4SentencesTravel, 'travel', 4),
  ...toSentenceCards(level4SentencesBusiness, 'business', 4),
].map(withTip);
