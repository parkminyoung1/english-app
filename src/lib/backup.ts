import type { DailyRecord, Settings } from '@/types';
import type { Snapshot } from './db';
import { normalizeProgress } from './progress';
import type { StoredProgress } from './progress';
import { normalizeSettings } from './settings';

const APP_ID = 'english-app';
const BACKUP_VERSION = 1;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const GOAL_RANGE = { min: 1, max: 100 } as const;
export const RATE_RANGE = { min: 0.5, max: 1.2, step: 0.1 } as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isDateString(value: unknown): value is string {
  return typeof value === 'string' && DATE_PATTERN.test(value);
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isCardProgress(value: unknown): value is StoredProgress {
  return (
    isRecord(value) &&
    typeof value.cardId === 'string' &&
    isCount(value.repetitions) &&
    isCount(value.intervalDays) &&
    typeof value.easeFactor === 'number' &&
    Number.isFinite(value.easeFactor) &&
    isDateString(value.dueDate) &&
    isDateString(value.lastReviewed) &&
    // 익힌 카드 표시와 답한 시각은 예전 백업에 없다
    (value.mastered === undefined || typeof value.mastered === 'boolean') &&
    (value.updatedAt === undefined ||
      (typeof value.updatedAt === 'string' && !Number.isNaN(Date.parse(value.updatedAt))))
  );
}

function isDailyRecord(value: unknown): value is DailyRecord {
  return isRecord(value) && isDateString(value.date) && isCount(value.count);
}

function isSettings(value: unknown): value is Settings {
  return (
    isRecord(value) &&
    typeof value.dailyGoal === 'number' &&
    Number.isInteger(value.dailyGoal) &&
    value.dailyGoal >= GOAL_RANGE.min &&
    value.dailyGoal <= GOAL_RANGE.max &&
    typeof value.speechRate === 'number' &&
    value.speechRate >= RATE_RANGE.min &&
    value.speechRate <= RATE_RANGE.max &&
    // 레벨 기능이 생기기 전에 만든 백업에는 이 값이 없다
    (value.unlockAllLevels === undefined || typeof value.unlockAllLevels === 'boolean') &&
    // 효과음·미션 기능이 생기기 전에 만든 백업에는 아래 값이 없다
    (value.soundEnabled === undefined || typeof value.soundEnabled === 'boolean') &&
    (value.completedMissions === undefined ||
      (Array.isArray(value.completedMissions) &&
        value.completedMissions.every((id) => typeof id === 'string'))) &&
    // 승급 시험이 생기기 전에 만든 백업에는 열린 레벨이 없다
    (value.openedLevel === undefined ||
      (typeof value.openedLevel === 'number' &&
        Number.isInteger(value.openedLevel) &&
        value.openedLevel >= 1))
  );
}

export function serializeBackup(snapshot: Snapshot, exportedAt: Date = new Date()): string {
  return JSON.stringify(
    { app: APP_ID, version: BACKUP_VERSION, exportedAt: exportedAt.toISOString(), ...snapshot },
    null,
    2,
  );
}

/** 백업 파일 내용을 검증해서 돌려준다. 형식이 맞지 않으면 Error를 던진다. */
export function parseBackup(text: string): Snapshot {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('JSON 파일이 아닙니다.');
  }
  if (!isRecord(parsed) || parsed.app !== APP_ID) {
    throw new Error('이 앱의 백업 파일이 아닙니다.');
  }
  if (parsed.version !== BACKUP_VERSION) {
    throw new Error('지원하지 않는 백업 버전입니다.');
  }
  const { progress, daily, settings } = parsed;
  if (!Array.isArray(progress) || !progress.every(isCardProgress)) {
    throw new Error('진도 데이터 형식이 올바르지 않습니다.');
  }
  if (!Array.isArray(daily) || !daily.every(isDailyRecord)) {
    throw new Error('학습 기록 형식이 올바르지 않습니다.');
  }
  if (!isSettings(settings)) {
    throw new Error('설정 값이 올바르지 않습니다.');
  }
  const normalized = progress.map(normalizeProgress);
  return { progress: normalized, daily, settings: normalizeSettings(settings, normalized) };
}

/** 브라우저에서 JSON 파일로 내려받기 */
export function downloadBackup(json: string, fileName: string): void {
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  // 파일 내려받기는 임시 링크 클릭 말고는 방법이 없어 여기서만 DOM을 직접 만든다
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
