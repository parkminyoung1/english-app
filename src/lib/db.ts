import { openDB } from 'idb';
import type { DBSchema, IDBPDatabase } from 'idb';
import type { CardProgress, DailyRecord, Settings } from '@/types';
import { normalizeProgress } from './progress';
import { normalizeSettings } from './settings';

const DB_NAME = 'english-app';
const DB_VERSION = 1;
const SETTINGS_KEY = 'settings';

interface AppDB extends DBSchema {
  progress: { key: string; value: CardProgress };
  daily: { key: string; value: DailyRecord };
  /** 예전 버전이 저장한 설정에는 나중에 생긴 값이 없을 수 있다 */
  settings: { key: string; value: Partial<Settings> };
}

export interface Snapshot {
  progress: CardProgress[];
  daily: DailyRecord[];
  settings: Settings;
}

let dbPromise: Promise<IDBPDatabase<AppDB>> | undefined;

function getDb(): Promise<IDBPDatabase<AppDB>> {
  dbPromise ??= openDB<AppDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      db.createObjectStore('progress', { keyPath: 'cardId' });
      db.createObjectStore('daily', { keyPath: 'date' });
      db.createObjectStore('settings');
    },
  });
  return dbPromise;
}

export async function loadSnapshot(): Promise<Snapshot> {
  const db = await getDb();
  const [progress, daily, settings] = await Promise.all([
    db.getAll('progress'),
    db.getAll('daily'),
    db.get('settings', SETTINGS_KEY),
  ]);
  // 예전 버전이 저장한 진도에는 익힌 카드 표시와 답한 시각이 없다
  const normalized = progress.map(normalizeProgress);
  const filled = normalizeSettings(settings, normalized);
  if (settings !== undefined && settings.openedLevel === undefined) {
    // 예전 규칙으로 열려 있던 레벨을 한 번 저장해 두면, 나중에 익힌 카드가 줄어도 닫히지 않는다
    await db.put('settings', filled, SETTINGS_KEY);
  }
  return { progress: normalized, daily, settings: filled };
}

/** 복습 결과 저장. countDate를 주면 그날 학습량도 같은 트랜잭션에서 1 올린다. */
export async function saveReview(progress: CardProgress, countDate?: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['progress', 'daily'], 'readwrite');
  await tx.objectStore('progress').put(progress);
  if (countDate !== undefined) {
    const store = tx.objectStore('daily');
    const current = await store.get(countDate);
    await store.put({ date: countDate, count: (current?.count ?? 0) + 1 });
  }
  await tx.done;
}

export async function saveSettings(settings: Settings): Promise<void> {
  const db = await getDb();
  await db.put('settings', settings, SETTINGS_KEY);
}

/** 백업 가져오기: 기존 내용을 지우고 통째로 바꾼다 */
export async function replaceAll(snapshot: Snapshot): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['progress', 'daily', 'settings'], 'readwrite');
  const progressStore = tx.objectStore('progress');
  const dailyStore = tx.objectStore('daily');
  await Promise.all([progressStore.clear(), dailyStore.clear()]);
  await Promise.all([
    ...snapshot.progress.map((item) => progressStore.put(item)),
    ...snapshot.daily.map((item) => dailyStore.put(item)),
    tx.objectStore('settings').put(snapshot.settings, SETTINGS_KEY),
  ]);
  await tx.done;
}
