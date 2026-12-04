export const CATEGORY_LABEL = {
  travel: '여행',
  business: '비즈니스',
} as const;
export type Category = keyof typeof CATEGORY_LABEL;

export const SITUATION_LABEL = {
  airport: '공항',
  hotel: '호텔',
  restaurant: '식당',
  directions: '길 묻기',
  shopping: '쇼핑',
  introduction: '자기소개',
  email: '이메일',
  meeting: '회의',
  phone: '전화',
  scheduling: '일정 조율',
} as const;
export type Situation = keyof typeof SITUATION_LABEL;

export const CARD_KIND_LABEL = {
  word: '단어',
  sentence: '문장',
} as const;
export type CardKind = keyof typeof CARD_KIND_LABEL;

/** 플래시카드·퀴즈가 공통으로 쓰는 학습 카드 한 장 */
export interface Card {
  id: string;
  kind: CardKind;
  category: Category;
  /** 난이도 레벨 (1부터) */
  level: number;
  en: string;
  ko: string;
  /** 단어 카드만: 쉬운 예문과 번역 */
  example?: string;
  exampleKo?: string;
  /** 문장 카드만: 상황 */
  situation?: Situation;
  /** 원어민이 실제로 쓰는 방식에 대한 짧은 설명 (있는 카드만) */
  tip?: string;
}

/** 카드별 간격 반복 상태 */
export interface CardProgress {
  cardId: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  /** 다음 복습일 (YYYY-MM-DD) */
  dueDate: string;
  lastReviewed: string;
  /** '알아요'로 답해서 익힌 카드인지. '헷갈려요'·'몰라요'로 답하거나 확인 게임에서 틀리면 빠진다. */
  mastered: boolean;
  /** 마지막으로 답한 시각(ISO). 기기 사이에서 어느 쪽이 최신인지 가릴 때 쓴다. */
  updatedAt: string;
}

/** 하루 학습량 */
export interface DailyRecord {
  date: string;
  count: number;
}

export interface Settings {
  dailyGoal: number;
  speechRate: number;
  /** 조건을 채우지 않아도 모든 레벨을 열어 둔다 */
  unlockAllLevels: boolean;
  /** 승급 시험을 통과해서 열어 둔 가장 높은 레벨 (1부터). 한 번 열리면 다시 닫히지 않는다. */
  openedLevel: number;
  /** 정답·오답·완료 효과음 */
  soundEnabled: boolean;
  /** 도장을 받은 상황 미션 id */
  completedMissions: string[];
}

export const DEFAULT_SETTINGS: Settings = {
  dailyGoal: 10,
  speechRate: 0.8,
  unlockAllLevels: false,
  openedLevel: 1,
  soundEnabled: true,
  completedMissions: [],
};
