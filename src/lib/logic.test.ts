import { describe, expect, it } from 'vitest';
import {
  MAX_TALK_INPUT,
  TALK_ROLE,
  TALK_SCENARIOS,
  defaultTalkLevel,
  parseTalkReply,
  toTalkMessages,
} from '@/lib/talk';
import { ALL_CARDS, CARD_TIPS } from '@/data';
import { DEFAULT_SETTINGS } from '@/types';
import type { Card, CardProgress } from '@/types';
import { isMeaningMatch, suggestGrade } from './answer';
import { parseBackup, serializeBackup } from './backup';
import { buildCheckQuestions } from './checkup';
import { DAY_STATE, addDays, bestStreak, buildCalendar, calcStreak } from './date';
import {
  EXAM_SIZE,
  examPassCount,
  getLevelStatus,
  isExamPassed,
  levelByMastery,
} from './level';
import { buildMissionQuestions, buildMissions } from './mission';
import { normalizeProgress } from './progress';
import { buildChoiceQuestion, buildOrderQuestion, isOrderCorrect } from './quiz';
import { GRADE, review } from './sm2';
import { mergeSnapshots, replaceWithRemote } from './sync';
import {
  MAX_RECORD_SECONDS,
  WAV_SAMPLE_RATE,
  bytesToBase64,
  downsample,
  encodeWav,
  mixToMono,
  toWavBase64,
} from './wav';
import { buildStudyQueue, listUnknown } from './study';

const TODAY = '2026-12-02';

describe('콘텐츠', () => {
  const count = (level: number, kind: Card['kind'], category: Card['category']) =>
    ALL_CARDS.filter(
      (card) => card.level === level && card.kind === kind && card.category === category,
    ).length;

  it.each([1, 2, 3, 4])('레벨 %i에 단어 50개씩, 문장 30개씩 들어 있다', (level) => {
    expect(count(level, 'word', 'travel')).toBe(50);
    expect(count(level, 'word', 'business')).toBe(50);
    expect(count(level, 'sentence', 'travel')).toBe(30);
    expect(count(level, 'sentence', 'business')).toBe(30);
  });

  it('상황마다 문장이 6개씩 있다', () => {
    const perSituation = new Map<string, number>();
    for (const card of ALL_CARDS.filter((item) => item.kind === 'sentence')) {
      const key = `${card.level}-${card.situation}`;
      perSituation.set(key, (perSituation.get(key) ?? 0) + 1);
    }
    expect(perSituation.size).toBe(40);
    expect([...perSituation.values()].every((value) => value === 6)).toBe(true);
  });

  it('원어민 팁은 모두 실제 카드에 붙어 있다', () => {
    const ids = new Set(ALL_CARDS.map((card) => card.id));
    const tipIds = Object.keys(CARD_TIPS);
    expect(tipIds.length).toBeGreaterThan(0);
    expect(tipIds.filter((id) => !ids.has(id))).toEqual([]);
    expect(ALL_CARDS.filter((card) => card.tip).length).toBe(tipIds.length);
  });

  it('카드 id가 겹치지 않는다', () => {
    expect(new Set(ALL_CARDS.map((card) => card.id)).size).toBe(ALL_CARDS.length);
  });
});

describe('날짜', () => {
  it('월·연도를 넘겨서 더한다', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('연속 학습일을 센다', () => {
    const daily = { '2026-12-02': 3, '2026-12-01': 10, '2026-11-30': 1, '2026-11-27': 5 };
    expect(calcStreak(daily, TODAY)).toBe(3);
  });

  it('오늘 아직 안 했으면 어제까지의 연속일을 유지한다', () => {
    expect(calcStreak({ '2026-12-01': 2, '2026-11-30': 2 }, TODAY)).toBe(2);
    expect(calcStreak({}, TODAY)).toBe(0);
  });

  it('하루 빠진 날은 쉬는 날로 봐주고 연속일에는 세지 않는다', () => {
    // 11-29 하루를 쉬었다
    const daily = { '2026-12-02': 1, '2026-12-01': 1, '2026-11-30': 1, '2026-11-28': 1 };
    expect(calcStreak(daily, TODAY)).toBe(4);
    // 어제를 쉬고 오늘 아직 안 했어도 이어진다
    expect(calcStreak({ '2026-11-30': 2 }, TODAY)).toBe(1);
  });

  it('이틀 연속 빠지거나 7일 안에 두 번 빠지면 끊긴다', () => {
    expect(calcStreak({ '2026-12-02': 1, '2026-11-29': 1 }, TODAY)).toBe(1);
    // 12-01과 11-29 두 번 쉬었다 → 두 번째 쉬는 날에서 끊긴다
    const daily = { '2026-12-02': 1, '2026-11-30': 1, '2026-11-28': 1 };
    expect(calcStreak(daily, TODAY)).toBe(2);
  });

  it('최고 연속 학습일을 구한다', () => {
    const daily = {
      '2026-11-10': 1,
      '2026-11-11': 1,
      '2026-11-12': 1,
      '2026-11-13': 1,
      '2026-12-02': 1,
    };
    expect(bestStreak(daily)).toBe(4);
    expect(bestStreak({})).toBe(0);
  });

  it('달력은 월요일에 시작하고 이번 주가 마지막 줄이다', () => {
    // 2026-12-02는 수요일
    const weeks = buildCalendar({ '2026-12-01': 10, '2026-11-30': 3 }, TODAY, 10);
    expect(weeks).toHaveLength(5);
    const lastWeek = weeks[4];
    expect(lastWeek.map((day) => day.date)).toEqual([
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);
    expect(lastWeek.map((day) => day.state)).toEqual([
      DAY_STATE.STUDIED,
      DAY_STATE.GOAL,
      DAY_STATE.NONE,
      DAY_STATE.FUTURE,
      DAY_STATE.FUTURE,
      DAY_STATE.FUTURE,
      DAY_STATE.FUTURE,
    ]);
    expect(lastWeek[2].isToday).toBe(true);
    expect(weeks[0][0].date).toBe('2026-11-02');
  });
});

describe('SM-2', () => {
  it('앎을 이어서 누르면 1일 → 6일 → 간격×용이도로 늘어난다', () => {
    const first = review('a', undefined, GRADE.GOOD, TODAY);
    expect(first).toMatchObject({ cardId: 'a', repetitions: 1, intervalDays: 1, dueDate: '2026-12-03' });
    const second = review('a', first, GRADE.GOOD, TODAY);
    expect(second.intervalDays).toBe(6);
    const third = review('a', second, GRADE.GOOD, TODAY);
    expect(third.intervalDays).toBe(Math.round(6 * third.easeFactor));
    expect(third.intervalDays).toBeGreaterThan(6);
  });

  it('애매는 앎보다 간격이 짧고 용이도가 내려간다', () => {
    const first = review('a', undefined, GRADE.GOOD, TODAY);
    const hard = review('a', first, GRADE.HARD, TODAY);
    const good = review('a', first, GRADE.GOOD, TODAY);
    expect(hard.intervalDays).toBeLessThan(good.intervalDays);
    expect(hard.easeFactor).toBeLessThan(first.easeFactor);
  });

  it('모름은 처음으로 돌아가고 오늘 다시 나온다', () => {
    const learned = review('a', review('a', undefined, GRADE.GOOD, TODAY), GRADE.GOOD, TODAY);
    const again = review('a', learned, GRADE.AGAIN, TODAY);
    expect(again).toMatchObject({ repetitions: 0, intervalDays: 0, dueDate: TODAY });
  });

  it('용이도는 1.3 아래로 내려가지 않는다', () => {
    let state: CardProgress | undefined;
    for (let i = 0; i < 20; i += 1) state = review('a', state, GRADE.AGAIN, TODAY);
    expect(state?.easeFactor).toBe(1.3);
  });
});

describe('학습 순서', () => {
  it('복습할 카드가 먼저, 새 카드는 제한 개수만큼만 나온다', () => {
    const cards = ALL_CARDS.slice(0, 20);
    const progress: Record<string, CardProgress> = {
      [cards[5].id]: { ...review(cards[5].id, undefined, GRADE.GOOD, '2026-11-20') },
      [cards[6].id]: { ...review(cards[6].id, undefined, GRADE.GOOD, TODAY) },
    };
    const queue = buildStudyQueue(cards, progress, TODAY, 3);
    expect(queue.map((card) => card.id)).toEqual([cards[5].id, cards[0].id, cards[1].id, cards[2].id]);
  });
});

describe('레벨', () => {
  const level1 = ALL_CARDS.filter((card) => card.level === 1);
  const closed = { openedLevel: 1, unlockAll: false };
  const masterFirst = (count: number): Record<string, CardProgress> =>
    Object.fromEntries(
      level1.slice(0, count).map((card) => [card.id, review(card.id, undefined, GRADE.GOOD, TODAY)]),
    );
  const masterLevels = (levels: number[]): CardProgress[] =>
    ALL_CARDS.filter((card) => levels.includes(card.level)).map((card) =>
      review(card.id, undefined, GRADE.GOOD, TODAY),
    );

  it('처음에는 레벨 1만 열려 있다', () => {
    const status = getLevelStatus(ALL_CARDS, {}, closed);
    expect(status).toMatchObject({
      unlockedLevel: 1,
      maxLevel: 4,
      mastered: 0,
      levelTotal: 160,
      examReady: true,
    });
    expect(status.cards).toHaveLength(160);
  });

  it('승급 시험은 익힌 카드 수와 상관없이 볼 수 있지만, 레벨은 시험을 통과해야 열린다', () => {
    const all = getLevelStatus(ALL_CARDS, masterFirst(160), closed);
    expect(all).toMatchObject({ unlockedLevel: 1, mastered: 160, examReady: true });
    expect(all.cards).toHaveLength(160);
  });

  it('한 번 열린 레벨은 익힌 카드가 줄어도 닫히지 않는다', () => {
    const status = getLevelStatus(ALL_CARDS, {}, { openedLevel: 2, unlockAll: false });
    expect(status).toMatchObject({ unlockedLevel: 2, mastered: 0, examReady: true });
    expect(status.cards).toHaveLength(320);
  });

  it('헷갈려요나 몰라요로 답한 카드는 익힌 카드가 아니다', () => {
    for (const grade of [GRADE.HARD, GRADE.AGAIN]) {
      const progress = Object.fromEntries(
        level1.map((card) => [card.id, review(card.id, undefined, grade, TODAY)]),
      );
      expect(getLevelStatus(ALL_CARDS, progress, closed)).toMatchObject({ mastered: 0 });
    }
  });

  it('익힌 카드를 틀리면 익힌 카드에서 빠진다', () => {
    const [first] = level1;
    const known = review(first.id, undefined, GRADE.GOOD, TODAY);
    expect(known.mastered).toBe(true);
    expect(review(first.id, known, GRADE.AGAIN, TODAY).mastered).toBe(false);
    expect(review(first.id, known, GRADE.HARD, TODAY).mastered).toBe(false);
  });

  it('설정에서 미리 열 수 있고, 마지막 레벨에는 승급 시험이 없다', () => {
    const status = getLevelStatus(ALL_CARDS, {}, { openedLevel: 1, unlockAll: true });
    expect(status.unlockedLevel).toBe(4);
    expect(status.cards).toHaveLength(640);
    const last = Object.fromEntries(masterLevels([4]).map((item) => [item.cardId, item]));
    expect(getLevelStatus(ALL_CARDS, last, { openedLevel: 4, unlockAll: false }).examReady).toBe(false);
  });

  it('승급 시험은 20문제 중 16문제 이상 맞히면 통과한다', () => {
    expect(examPassCount(EXAM_SIZE)).toBe(16);
    expect(isExamPassed(16, 20)).toBe(true);
    expect(isExamPassed(15, 20)).toBe(false);
    expect(isExamPassed(0, 0)).toBe(false);
  });

  it('승급 시험이 생기기 전에 열려 있던 레벨은 그대로 이어받는다', () => {
    expect(levelByMastery(ALL_CARDS, [])).toBe(1);
    expect(levelByMastery(ALL_CARDS, masterLevels([1, 2]))).toBe(3);
    expect(levelByMastery(ALL_CARDS, masterLevels([1, 2, 3]))).toBe(4);
    // 레벨 1을 건너뛰고 위 레벨만 익혀서는 열리지 않는다
    expect(levelByMastery(ALL_CARDS, masterLevels([2, 3]))).toBe(1);

    const old = JSON.parse(
      serializeBackup({ progress: masterLevels([1]), daily: [], settings: DEFAULT_SETTINGS }),
    );
    delete old.settings.openedLevel;
    expect(parseBackup(JSON.stringify(old)).settings.openedLevel).toBe(2);
  });
});

describe('퀴즈', () => {
  const words = ALL_CARDS.filter((card) => card.kind === 'word');
  const sentences = ALL_CARDS.filter((card) => card.kind === 'sentence');

  it('4지선다는 정답을 포함하고 뜻이 겹치지 않는다', () => {
    for (const target of words) {
      const { choices } = buildChoiceQuestion(target, words);
      expect(choices).toHaveLength(4);
      expect(choices).toContain(target);
      expect(new Set(choices.map((choice) => choice.ko)).size).toBe(4);
    }
  });

  it('순서 맞추기는 같은 단어들을 섞되 정답 그대로 내지 않는다', () => {
    for (const target of sentences) {
      const { tokens, answer } = buildOrderQuestion(target);
      expect([...tokens].sort()).toEqual([...answer].sort());
      expect(isOrderCorrect(tokens, answer)).toBe(false);
      expect(isOrderCorrect(answer, answer)).toBe(true);
    }
  });
});

describe('백업', () => {
  const snapshot = {
    progress: [review('wt-01', undefined, GRADE.GOOD, TODAY)],
    daily: [{ date: TODAY, count: 4 }],
    settings: { ...DEFAULT_SETTINGS, unlockAllLevels: true },
  };

  it('레벨 기능 이전에 만든 백업도 읽는다', () => {
    const old = JSON.parse(serializeBackup(snapshot));
    delete old.settings.unlockAllLevels;
    expect(parseBackup(JSON.stringify(old)).settings.unlockAllLevels).toBe(false);
  });

  it('내보낸 파일을 그대로 다시 읽는다', () => {
    expect(parseBackup(serializeBackup(snapshot))).toEqual(snapshot);
  });

  it('형식이 틀린 파일은 거부한다', () => {
    expect(() => parseBackup('안녕')).toThrow();
    expect(() => parseBackup('{"app":"other"}')).toThrow();
    const broken = JSON.parse(serializeBackup(snapshot));
    broken.progress[0].dueDate = 'tomorrow';
    expect(() => parseBackup(JSON.stringify(broken))).toThrow();
  });
});

describe('동기화', () => {
  const settings = { ...DEFAULT_SETTINGS };
  const card = (cardId: string, lastReviewed: string, time = '09:00:00'): CardProgress => ({
    cardId,
    repetitions: 1,
    intervalDays: 1,
    easeFactor: 2.5,
    dueDate: addDays(lastReviewed, 1),
    lastReviewed,
    mastered: true,
    updatedAt: `${lastReviewed}T${time}.000Z`,
  });

  it('카드마다 더 나중에 복습한 쪽을 따른다', () => {
    const local = {
      progress: [card('a', '2026-12-02'), card('b', '2026-11-30'), card('c', '2026-12-01')],
      daily: [],
      settings,
    };
    const remote = {
      progress: [card('a', '2026-12-01'), card('b', '2026-12-01'), card('d', '2026-12-01')],
      daily: [],
      openedLevel: 1,
    };
    const result = mergeSnapshots(local, remote);
    const byId = Object.fromEntries(result.merged.progress.map((item) => [item.cardId, item]));

    expect(byId.a.lastReviewed).toBe('2026-12-02');
    expect(byId.b.lastReviewed).toBe('2026-12-01');
    expect(Object.keys(byId).sort()).toEqual(['a', 'b', 'c', 'd']);
    // 기기가 최신이거나 서버에 없는 카드만 올린다
    expect(result.toPush.progress.map((item) => item.cardId).sort()).toEqual(['a', 'c']);
    expect(result.localChanged).toBe(true);
  });

  it('같은 날이면 더 늦게 답한 쪽을 따른다', () => {
    // 기기에서 아침에 알아요로 답했고, 다른 기기에서 저녁에 틀려서 익힌 카드에서 빠졌다
    const remoteLater = { ...card('a', TODAY, '20:00:00'), mastered: false, repetitions: 0 };
    const local = { progress: [card('a', TODAY, '08:00:00')], daily: [], settings };
    const result = mergeSnapshots(local, { progress: [remoteLater], daily: [], openedLevel: 1 });
    expect(result.merged.progress[0].mastered).toBe(false);
    expect(result.toPush.progress).toHaveLength(0);

    // 반대로 기기가 더 늦으면 기기 것을 올린다
    const pushed = mergeSnapshots({ progress: [remoteLater], daily: [], settings }, {
      progress: [card('a', TODAY, '08:00:00')],
      daily: [],
      openedLevel: 1,
    });
    expect(pushed.toPush.progress).toHaveLength(1);
  });

  it('서버가 돌려주는 시각 표기(+00:00)가 달라도 같은 시각으로 본다', () => {
    const local = { progress: [card('a', TODAY)], daily: [], settings };
    const remote = { ...card('a', TODAY), updatedAt: `${TODAY}T09:00:00+00:00` };
    const result = mergeSnapshots(local, { progress: [remote], daily: [], openedLevel: 1 });
    expect(result.localChanged).toBe(false);
    expect(result.toPush.progress).toHaveLength(0);
  });

  it('날짜별 학습량은 큰 쪽을 따른다', () => {
    const local = {
      progress: [],
      daily: [
        { date: '2026-12-01', count: 5 },
        { date: '2026-12-02', count: 3 },
      ],
      settings,
    };
    const remote = {
      progress: [],
      daily: [
        { date: '2026-12-01', count: 2 },
        { date: '2026-12-02', count: 8 },
        { date: '2026-11-30', count: 4 },
      ],
      openedLevel: 1,
    };
    const result = mergeSnapshots(local, remote);
    const counts = Object.fromEntries(result.merged.daily.map((item) => [item.date, item.count]));

    expect(counts).toEqual({ '2026-12-01': 5, '2026-12-02': 8, '2026-11-30': 4 });
    expect(result.toPush.daily).toEqual([{ date: '2026-12-01', count: 5 }]);
  });

  it('양쪽이 같으면 올릴 것도 바꿀 것도 없다', () => {
    const data = { progress: [card('a', TODAY)], daily: [{ date: TODAY, count: 1 }] };
    const result = mergeSnapshots({ ...data, settings }, { ...data, openedLevel: 1 });
    expect(result.localChanged).toBe(false);
    expect(result.toPush).toEqual({ progress: [], daily: [], openedLevel: null });
  });

  it('열린 레벨은 높은 쪽을 따른다', () => {
    const empty = { progress: [], daily: [] };
    // 다른 기기에서 시험을 통과했으면 이 기기에도 열린다
    const pulled = mergeSnapshots({ ...empty, settings }, { ...empty, openedLevel: 3 });
    expect(pulled.merged.settings.openedLevel).toBe(3);
    expect(pulled.localChanged).toBe(true);
    expect(pulled.toPush.openedLevel).toBeNull();

    // 이 기기에서 통과했으면 서버에 올린다
    const mine = { ...settings, openedLevel: 2 };
    const pushed = mergeSnapshots({ ...empty, settings: mine }, { ...empty, openedLevel: 1 });
    expect(pushed.merged.settings.openedLevel).toBe(2);
    expect(pushed.localChanged).toBe(false);
    expect(pushed.toPush.openedLevel).toBe(2);
  });

  it('다른 계정이면 기기 진도를 섞지 않고 서버 내용으로 바꾼다', () => {
    const local = { progress: [card('a', TODAY)], daily: [{ date: TODAY, count: 9 }], settings };
    const remote = { progress: [card('b', '2026-12-01')], daily: [], openedLevel: 3 };
    const result = replaceWithRemote(local, remote);

    expect(result.merged.progress.map((item) => item.cardId)).toEqual(['b']);
    expect(result.merged.daily).toEqual([]);
    expect(result.merged.settings).toEqual({ ...settings, openedLevel: 3 });
    expect(result.toPush).toEqual({ progress: [], daily: [], openedLevel: null });
  });
});

describe('뜻 입력 채점', () => {
  it('띄어쓰기와 앞뒤 공백은 봐준다', () => {
    expect(isMeaningMatch(' 여권 ', '여권')).toBe(true);
    expect(isMeaningMatch('아침식사', '아침 식사')).toBe(true);
    expect(isMeaningMatch('여권증', '여권')).toBe(false);
  });

  it('뜻이 여러 개면 하나만 맞아도 되고 괄호 안 설명은 무시한다', () => {
    expect(isMeaningMatch('티켓', '표, 티켓')).toBe(true);
    expect(isMeaningMatch('예약', '예약(하다)')).toBe(true);
    expect(isMeaningMatch('', '표, 티켓')).toBe(false);
  });

  it('맞으면 알아요, 틀리면 몰라요를 고르고 비워 두면 고르지 않는다', () => {
    expect(suggestGrade('여권', '여권')).toBe(GRADE.GOOD);
    expect(suggestGrade('비자', '여권')).toBe(GRADE.AGAIN);
    expect(suggestGrade('   ', '여권')).toBeNull();
  });
});

describe('모르는 카드', () => {
  it('마지막에 몰라요로 답한 카드만 모은다', () => {
    const [first, second, third] = ALL_CARDS;
    const progress = {
      [first.id]: review(first.id, undefined, GRADE.AGAIN, TODAY),
      [second.id]: review(second.id, undefined, GRADE.GOOD, TODAY),
    };
    const unknown = listUnknown([first, second, third], progress);
    expect(unknown.map((card) => card.id)).toEqual([first.id]);
  });

  it('다시 공부해서 통과하면 목록에서 빠진다', () => {
    const [first] = ALL_CARDS;
    const failed = review(first.id, undefined, GRADE.AGAIN, TODAY);
    const passed = review(first.id, failed, GRADE.HARD, TODAY);
    expect(listUnknown([first], { [first.id]: passed })).toEqual([]);
  });
});

describe('상황 미션', () => {
  const levelOne = ALL_CARDS.filter((card) => card.level === 1);

  it('레벨마다 상황별로 하나씩 만든다', () => {
    expect(buildMissions(levelOne)).toHaveLength(10);
    expect(buildMissions(ALL_CARDS)).toHaveLength(40);
    expect(new Set(buildMissions(ALL_CARDS).map((mission) => mission.id)).size).toBe(40);
  });

  it('미션에는 그 상황의 문장과, 문장에 실제로 나오는 단어가 들어간다', () => {
    for (const mission of buildMissions(ALL_CARDS)) {
      expect(mission.sentences).toHaveLength(6);
      expect(mission.sentences.every((card) => card.situation === mission.situation)).toBe(true);
      expect(mission.words.length).toBeLessThanOrEqual(5);
      for (const word of mission.words) {
        const text = mission.sentences.map((card) => card.en.toLowerCase()).join(' ');
        expect(text).toContain(word.en.toLowerCase());
        expect(word.level).toBeLessThanOrEqual(mission.level);
      }
    }
  });

  it('퀴즈는 단어마다 뜻 고르기, 문장마다 순서 맞추기를 낸다', () => {
    const [mission] = buildMissions(levelOne);
    const pool = levelOne.filter((card) => card.kind === 'word');
    const questions = buildMissionQuestions(mission, pool);

    expect(questions).toHaveLength(mission.words.length + mission.sentences.length);
    expect(questions.filter((item) => item.kind === 'order')).toHaveLength(6);
  });

  it('옛 백업에 효과음·미션 값이 없어도 기본값으로 읽는다', () => {
    const old = JSON.parse(serializeBackup({ progress: [], daily: [], settings: DEFAULT_SETTINGS }));
    delete old.settings.soundEnabled;
    delete old.settings.completedMissions;
    const { settings } = parseBackup(JSON.stringify(old));
    expect(settings.soundEnabled).toBe(true);
    expect(settings.completedMissions).toEqual([]);
  });
});

describe('익힌 카드 확인', () => {
  const words = ALL_CARDS.filter((card) => card.kind === 'word' && card.level === 1);
  const sentences = ALL_CARDS.filter((card) => card.kind === 'sentence' && card.level === 1);

  it('익힌 카드에서 고른 수만큼 뽑고, 모자라면 있는 만큼만 낸다', () => {
    const mastered = [...words.slice(0, 15), ...sentences.slice(0, 15)];
    expect(buildCheckQuestions(mastered, words, 10)).toHaveLength(10);
    expect(buildCheckQuestions(mastered, words, 20)).toHaveLength(20);
    expect(buildCheckQuestions(mastered.slice(0, 3), words, 10)).toHaveLength(3);
    expect(buildCheckQuestions([], words, 10)).toEqual([]);
  });

  it('단어는 뜻 고르기, 문장은 순서 맞추기로 내고 익힌 카드만 문제로 나온다', () => {
    const mastered = [...words.slice(0, 5), ...sentences.slice(0, 5)];
    const ids = new Set(mastered.map((card) => card.id));
    for (const item of buildCheckQuestions(mastered, words, 10)) {
      expect(ids.has(item.question.target.id)).toBe(true);
      expect(item.kind).toBe(item.question.target.kind === 'word' ? 'choice' : 'order');
    }
  });
});

describe('예전 진도 보정', () => {
  const legacy = {
    cardId: 'wt-01',
    repetitions: 2,
    easeFactor: 2.6,
    dueDate: '2026-12-08',
    lastReviewed: TODAY,
  };

  it('익힌 카드 표시가 없으면 예전 기준(복습 간격 6일 이상)으로 채운다', () => {
    expect(normalizeProgress({ ...legacy, intervalDays: 6 }).mastered).toBe(true);
    expect(normalizeProgress({ ...legacy, intervalDays: 1 }).mastered).toBe(false);
    expect(normalizeProgress({ ...legacy, intervalDays: 6 }).updatedAt).toBe(`${TODAY}T00:00:00.000Z`);
  });

  it('이미 값이 있으면 그대로 둔다', () => {
    const current = review('wt-01', undefined, GRADE.GOOD, TODAY, `${TODAY}T10:00:00.000Z`);
    expect(normalizeProgress(current)).toEqual(current);
  });

  it('예전 백업도 읽을 수 있다', () => {
    const old = JSON.stringify({
      app: 'english-app',
      version: 1,
      progress: [{ ...legacy, intervalDays: 6 }],
      daily: [],
      settings: { dailyGoal: 10, speechRate: 0.8 },
    });
    expect(parseBackup(old).progress[0]).toMatchObject({ mastered: true });
  });
});

describe('AI 회화', () => {
  it('AI 답에서 대답과 교정을 꺼낸다', () => {
    const text = '{"reply": "Nice! Where do you work?", "replyKo": "좋아요! 어디서 일하세요?", "correction": "I work at a bank.", "note": "work 뒤에 at을 써요."}';
    expect(parseTalkReply(text, 'I work bank')).toEqual({
      heard: '',
      reply: 'Nice! Where do you work?',
      replyKo: '좋아요! 어디서 일하세요?',
      correction: 'I work at a bank.',
      note: 'work 뒤에 at을 써요.',
    });
  });

  it('JSON 앞뒤에 다른 글이 붙어 와도 읽는다', () => {
    const text = 'Here you go: {"reply": "Hello!", "correction": "", "note": ""} Thanks.';
    expect(parseTalkReply(text)).toEqual({
      heard: '',
      reply: 'Hello!',
      replyKo: '',
      correction: '',
      note: '',
    });
  });

  it('대소문자와 문장부호만 다른 교정은 교정으로 치지 않는다', () => {
    const text = '{"reply": "Great.", "correction": "I am fine, thank you.", "note": "쉼표를 넣어요."}';
    expect(parseTalkReply(text, 'i am fine thank you')).toEqual({
      heard: '',
      reply: 'Great.',
      replyKo: '',
      correction: '',
      note: '',
    });
  });

  it('녹음으로 말하면 AI가 받아 적은 말을 꺼내고, 그 말과 같은 교정은 버린다', () => {
    const fixed = '{"heard": "I go school yesterday", "reply": "Oh, nice.", "correction": "I went to school yesterday.", "note": "과거는 went를 써요."}';
    expect(parseTalkReply(fixed)).toMatchObject({
      heard: 'I go school yesterday',
      correction: 'I went to school yesterday.',
    });

    const same = '{"heard": "i am fine thank you", "reply": "Great.", "correction": "I am fine, thank you.", "note": "x"}';
    expect(parseTalkReply(same)).toMatchObject({ heard: 'i am fine thank you', correction: '' });
  });

  it('글로 말했으면 AI가 적어 보낸 heard는 쓰지 않는다', () => {
    const text = '{"heard": "something else", "reply": "Hi."}';
    expect(parseTalkReply(text, 'hello')?.heard).toBe('');
  });

  it('대답이 없거나 JSON이 아니면 null', () => {
    expect(parseTalkReply('{"correction": "x"}')).toBeNull();
    expect(parseTalkReply('sorry, I cannot')).toBeNull();
    expect(parseTalkReply('{broken')).toBeNull();
  });

  it('서버에는 최근 대화만, 정해진 길이까지만 보낸다', () => {
    const turns = Array.from({ length: 40 }, (_, index) => ({
      role: index % 2 === 0 ? TALK_ROLE.ASSISTANT : TALK_ROLE.USER,
      text: 'a'.repeat(1000),
      correction: 'b',
    }));
    const messages = toTalkMessages(turns);
    expect(messages).toHaveLength(24);
    expect(messages.at(-1)).toEqual({ role: TALK_ROLE.USER, text: 'a'.repeat(MAX_TALK_INPUT) });
  });

  it('상황마다 첫 마디가 있고 id가 겹치지 않는다', () => {
    expect(new Set(TALK_SCENARIOS.map((scenario) => scenario.id)).size).toBe(TALK_SCENARIOS.length);
    expect(TALK_SCENARIOS.every((scenario) => scenario.opening.length > 0)).toBe(true);
    expect(TALK_SCENARIOS.every((scenario) => scenario.openingKo.length > 0)).toBe(true);
  });

  it('회화 난이도는 학습 레벨을 따르되 범위를 벗어나지 않는다', () => {
    expect(defaultTalkLevel(2)).toBe(2);
    expect(defaultTalkLevel(0)).toBe(1);
    expect(defaultTalkLevel(9)).toBe(4);
  });
});

describe('녹음 변환', () => {
  it('여러 채널을 한 채널로 합친다', () => {
    const mono = mixToMono([new Float32Array([1, 0]), new Float32Array([0, 0.5])]);
    expect(Array.from(mono)).toEqual([0.5, 0.25]);
  });

  it('샘플 수를 구간 평균으로 줄인다', () => {
    const samples = new Float32Array([0, 1, 0.5, 0.5, -1, -1]);
    expect(Array.from(downsample(samples, 48000, 16000))).toEqual([0.5, -0.5]);
    expect(downsample(samples, 8000, 16000)).toBe(samples);
  });

  it('WAV 머리말과 16비트 소리를 쓴다', () => {
    const wav = encodeWav(new Float32Array([0, 1, -1, 2]), WAV_SAMPLE_RATE);
    const view = new DataView(wav.buffer);
    expect(String.fromCharCode(...wav.subarray(0, 4))).toBe('RIFF');
    expect(String.fromCharCode(...wav.subarray(8, 12))).toBe('WAVE');
    expect(wav).toHaveLength(44 + 8);
    expect(view.getUint32(24, true)).toBe(WAV_SAMPLE_RATE);
    expect(view.getUint32(40, true)).toBe(8);
    expect(view.getInt16(46, true)).toBe(32767);
    expect(view.getInt16(48, true)).toBe(-32767);
    // 범위를 넘는 값은 최대 크기로 자른다
    expect(view.getInt16(50, true)).toBe(32767);
  });

  it('바이트를 base64로 바꾼다', () => {
    expect(bytesToBase64(new Uint8Array([72, 105, 33]))).toBe('SGkh');
  });

  it('아무 소리도 없으면 보내지 않고, 길면 정해진 길이까지만 보낸다', () => {
    expect(toWavBase64([new Float32Array(16000)], 16000)).toBeNull();
    expect(toWavBase64([], 16000)).toBeNull();

    const long = new Float32Array(WAV_SAMPLE_RATE * (MAX_RECORD_SECONDS + 5)).fill(0.5);
    const base64 = toWavBase64([long], WAV_SAMPLE_RATE);
    const bytes = 44 + WAV_SAMPLE_RATE * MAX_RECORD_SECONDS * 2;
    expect(base64).toHaveLength(Math.ceil(bytes / 3) * 4);
    // 서버 기능이 받는 길이(MAX_AUDIO_LENGTH) 안에 들어와야 한다
    expect(base64?.length).toBeLessThanOrEqual(900_000);
  });
});
