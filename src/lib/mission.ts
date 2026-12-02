import { SITUATION_LABEL } from '@/types';
import type { Card, Category, Situation } from '@/types';
import { buildChoiceQuestion, buildOrderQuestion, shuffle } from './quiz';
import type { ChoiceQuestion, OrderQuestion, Rng } from './quiz';

/** 상황 하나를 단어 → 문장 → 퀴즈로 끝내는 묶음 */
export interface Mission {
  id: string;
  situation: Situation;
  category: Category;
  level: number;
  title: string;
  icon: string;
  words: Card[];
  sentences: Card[];
}

export type MissionQuestion =
  | { kind: 'choice'; question: ChoiceQuestion }
  | { kind: 'order'; question: OrderQuestion };

const MISSION_INFO: Record<Situation, { title: string; icon: string }> = {
  airport: { title: '공항 통과하기', icon: '✈️' },
  hotel: { title: '호텔 체크인하기', icon: '🏨' },
  restaurant: { title: '식당에서 주문하기', icon: '🍽️' },
  directions: { title: '길 찾아가기', icon: '🧭' },
  shopping: { title: '쇼핑하기', icon: '🛍️' },
  introduction: { title: '자기소개하기', icon: '🙋' },
  email: { title: '이메일 쓰기', icon: '📧' },
  meeting: { title: '회의 참여하기', icon: '👥' },
  phone: { title: '전화 받기', icon: '📞' },
  scheduling: { title: '일정 잡기', icon: '📅' },
};

const SITUATIONS = Object.keys(SITUATION_LABEL) as Situation[];
/** 미션 하나에 넣는 단어 수 상한 */
const MAX_WORDS = 5;

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 문장들 안에 그 단어가 (다른 단어의 일부가 아니라) 낱말로 나오는지 */
function appearsIn(word: Card, sentences: Card[]): boolean {
  const pattern = new RegExp(`\\b${escapeRegExp(word.en)}\\b`, 'i');
  return sentences.some((sentence) => pattern.test(sentence.en));
}

export function missionId(level: number, situation: Situation): string {
  return `${level}-${situation}`;
}

/**
 * 열린 카드로 미션 목록을 만든다. 레벨마다 상황별로 하나씩.
 * 단어에는 상황 표시가 없어서, 그 상황의 문장에 실제로 나오는 단어를 골라 넣는다.
 */
export function buildMissions(cards: Card[]): Mission[] {
  const levels = [...new Set(cards.map((card) => card.level))].sort((a, b) => a - b);
  const missions: Mission[] = [];

  for (const level of levels) {
    for (const situation of SITUATIONS) {
      const sentences = cards.filter(
        (card) => card.kind === 'sentence' && card.level === level && card.situation === situation,
      );
      if (sentences.length === 0) continue;

      const { category } = sentences[0];
      const words = cards
        .filter(
          (card) =>
            card.kind === 'word' &&
            card.category === category &&
            card.level <= level &&
            appearsIn(card, sentences),
        )
        .slice(0, MAX_WORDS);

      missions.push({
        id: missionId(level, situation),
        situation,
        category,
        level,
        ...MISSION_INFO[situation],
        words,
        sentences,
      });
    }
  }
  return missions;
}

/** 미션 마지막 퀴즈: 단어는 뜻 고르기, 문장은 단어 순서 맞추기 */
export function buildMissionQuestions(
  mission: Mission,
  wordPool: Card[],
  rng: Rng = Math.random,
): MissionQuestion[] {
  const choices: MissionQuestion[] = mission.words.map((word) => ({
    kind: 'choice',
    question: buildChoiceQuestion(word, wordPool, rng),
  }));
  const orders: MissionQuestion[] = mission.sentences.map((sentence) => ({
    kind: 'order',
    question: buildOrderQuestion(sentence, rng),
  }));
  return [...shuffle(choices, rng), ...shuffle(orders, rng)];
}
