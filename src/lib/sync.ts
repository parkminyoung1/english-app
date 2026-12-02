import type { CardProgress, DailyRecord } from '@/types';
import type { Snapshot } from './db';

/** 서버에 저장하는 내용. 설정(목표·말하기 속도)은 기기마다 다를 수 있어 동기화하지 않는다. */
export interface RemoteData {
  progress: CardProgress[];
  daily: DailyRecord[];
}

export interface MergeResult {
  /** 합친 결과 (기기에 저장할 내용) */
  merged: Snapshot;
  /** 서버보다 기기가 최신이라 서버에 올려야 하는 행 */
  toPush: RemoteData;
  /** 합친 결과가 기기 내용과 달라 기기에 다시 저장해야 하는지 */
  localChanged: boolean;
}

/** a가 b보다 나중 상태인지: 마지막 복습일이 늦은 쪽, 같은 날이면 복습 횟수가 많은 쪽 */
function isNewer(a: CardProgress, b: CardProgress): boolean {
  if (a.lastReviewed !== b.lastReviewed) return a.lastReviewed > b.lastReviewed;
  return a.repetitions > b.repetitions;
}

function isSameProgress(a: CardProgress, b: CardProgress): boolean {
  return (
    a.lastReviewed === b.lastReviewed &&
    a.repetitions === b.repetitions &&
    a.dueDate === b.dueDate &&
    a.intervalDays === b.intervalDays
  );
}

/**
 * 기기와 서버의 진도를 합친다.
 * - 카드: 더 나중에 복습한 쪽을 따른다.
 * - 날짜별 학습량: 큰 쪽을 따른다 (같은 날 두 기기에서 공부해도 더하지 않는다).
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

  return {
    merged: { progress, daily, settings: local.settings },
    toPush: { progress: pushProgress, daily: pushDaily },
    localChanged,
  };
}

/** 다른 계정으로 로그인했을 때: 기기 진도를 섞지 않고 서버 내용으로 바꾼다 (설정은 유지) */
export function replaceWithRemote(local: Snapshot, remote: RemoteData): MergeResult {
  return {
    merged: { progress: remote.progress, daily: remote.daily, settings: local.settings },
    toPush: { progress: [], daily: [] },
    localChanged: true,
  };
}
