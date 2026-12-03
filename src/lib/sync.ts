import type { CardProgress, DailyRecord } from '@/types';
import type { Snapshot } from './db';

/** 서버에 저장하는 내용. 설정(목표·말하기 속도)은 기기마다 다를 수 있어 동기화하지 않는다. */
export interface RemoteData {
  progress: CardProgress[];
  daily: DailyRecord[];
  /** 승급 시험으로 열어 둔 가장 높은 레벨 */
  openedLevel: number;
}

/** 서버에 올릴 내용. 열린 레벨은 기기가 더 높을 때만 올린다 (아니면 null). */
export interface PushData {
  progress: CardProgress[];
  daily: DailyRecord[];
  openedLevel: number | null;
}

export interface MergeResult {
  /** 합친 결과 (기기에 저장할 내용) */
  merged: Snapshot;
  /** 서버보다 기기가 최신이라 서버에 올려야 하는 행 */
  toPush: PushData;
  /** 합친 결과가 기기 내용과 달라 기기에 다시 저장해야 하는지 */
  localChanged: boolean;
}

/** 답한 시각. 서버와 기기의 표기(Z, +00:00)가 달라도 비교되도록 숫자로 바꾼다 */
function answeredAt(item: CardProgress): number {
  return Date.parse(item.updatedAt);
}

/** a가 b보다 나중에 답한 상태인지 */
function isNewer(a: CardProgress, b: CardProgress): boolean {
  return answeredAt(a) > answeredAt(b);
}

function isSameProgress(a: CardProgress, b: CardProgress): boolean {
  return answeredAt(a) === answeredAt(b);
}

/**
 * 기기와 서버의 진도를 합친다.
 * - 카드: 더 나중에 답한 쪽을 따른다.
 * - 날짜별 학습량: 큰 쪽을 따른다 (같은 날 두 기기에서 공부해도 더하지 않는다).
 * - 열린 레벨: 높은 쪽을 따른다 (한 번 열린 레벨은 닫히지 않는다).
 */
export function mergeSnapshots(local: Snapshot, remote: RemoteData): MergeResult {
  const remoteProgress = new Map(remote.progress.map((item) => [item.cardId, item]));
  const localProgress = new Map(local.progress.map((item) => [item.cardId, item]));
  const progress: CardProgress[] = [];
  const pushProgress: CardProgress[] = [];
  let localChanged = false;

  for (const mine of local.progress) {
    const theirs = remoteProgress.get(mine.cardId);
    if (theirs === undefined || isNewer(mine, theirs)) {
      progress.push(mine);
      pushProgress.push(mine);
    } else if (isSameProgress(mine, theirs)) {
      progress.push(mine);
    } else {
      progress.push(theirs);
      localChanged = true;
    }
  }
  for (const theirs of remote.progress) {
    if (!localProgress.has(theirs.cardId)) {
      progress.push(theirs);
      localChanged = true;
    }
  }

  const remoteDaily = new Map(remote.daily.map((item) => [item.date, item.count]));
  const localDaily = new Map(local.daily.map((item) => [item.date, item.count]));
  const daily: DailyRecord[] = [];
  const pushDaily: DailyRecord[] = [];

  for (const mine of local.daily) {
    const theirs = remoteDaily.get(mine.date);
    if (theirs === undefined || mine.count > theirs) {
      daily.push(mine);
      pushDaily.push(mine);
    } else {
      daily.push({ date: mine.date, count: theirs });
      if (theirs > mine.count) localChanged = true;
    }
  }
  for (const theirs of remote.daily) {
    if (!localDaily.has(theirs.date)) {
      daily.push(theirs);
      localChanged = true;
    }
  }

  const mine = local.settings.openedLevel;
  const openedLevel = Math.max(mine, remote.openedLevel);
  if (openedLevel > mine) localChanged = true;

  return {
    merged: { progress, daily, settings: { ...local.settings, openedLevel } },
    toPush: {
      progress: pushProgress,
      daily: pushDaily,
      openedLevel: mine > remote.openedLevel ? mine : null,
    },
    localChanged,
  };
}

/** 다른 계정으로 로그인했을 때: 기기 진도를 섞지 않고 서버 내용으로 바꾼다 (설정은 유지) */
export function replaceWithRemote(local: Snapshot, remote: RemoteData): MergeResult {
  return {
    merged: {
      progress: remote.progress,
      daily: remote.daily,
      settings: { ...local.settings, openedLevel: remote.openedLevel },
    },
    toPush: { progress: [], daily: [], openedLevel: null },
    localChanged: true,
  };
}
