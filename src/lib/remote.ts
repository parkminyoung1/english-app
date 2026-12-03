import type { SupabaseClient } from '@supabase/supabase-js';
import { DEFAULT_SETTINGS } from '@/types';
import type { CardProgress, DailyRecord } from '@/types';
import type { PushData, RemoteData } from './sync';

const TABLE = {
  PROGRESS: 'card_progress',
  DAILY: 'daily_record',
  STATE: 'user_state',
} as const;

/** 한 번에 읽고 쓰는 행 수 (Supabase 기본 조회 한도 1000행 이내) */
const PAGE_SIZE = 500;

interface ProgressRow {
  card_id: string;
  repetitions: number;
  interval_days: number;
  ease_factor: number;
  due_date: string;
  last_reviewed: string;
  mastered: boolean;
  updated_at: string;
}

interface DailyRow {
  study_date: string;
  count: number;
}

const PROGRESS_COLUMNS =
  'card_id,repetitions,interval_days,ease_factor,due_date,last_reviewed,mastered,updated_at';
const DAILY_COLUMNS = 'study_date,count';

function toProgress(row: ProgressRow): CardProgress {
  return {
    cardId: row.card_id,
    repetitions: row.repetitions,
    intervalDays: row.interval_days,
    easeFactor: row.ease_factor,
    dueDate: row.due_date,
    lastReviewed: row.last_reviewed,
    mastered: row.mastered,
    updatedAt: row.updated_at,
  };
}

function toDaily(row: DailyRow): DailyRecord {
  return { date: row.study_date, count: row.count };
}

/** 한도를 넘지 않게 여러 번 나눠서 모두 읽는다. 행 단위 보안 때문에 본인 행만 돌아온다. */
async function fetchAll<Row>(
  client: SupabaseClient,
  table: string,
  columns: string,
  orderBy: string,
): Promise<Row[]> {
  const rows: Row[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await client
      .from(table)
      .select(columns)
      .order(orderBy)
      .range(from, from + PAGE_SIZE - 1)
      .overrideTypes<Row[], { merge: false }>();
    if (error) throw error;
    rows.push(...data);
    if (data.length < PAGE_SIZE) return rows;
  }
}

/** 계정에 저장된 열린 레벨. 아직 저장한 적이 없으면 1 */
async function fetchOpenedLevel(client: SupabaseClient): Promise<number> {
  const { data, error } = await client
    .from(TABLE.STATE)
    .select('opened_level')
    .maybeSingle()
    .overrideTypes<{ opened_level: number } | null, { merge: false }>();
  if (error) throw error;
  return data?.opened_level ?? DEFAULT_SETTINGS.openedLevel;
}

export async function fetchRemote(client: SupabaseClient): Promise<RemoteData> {
  const [progressRows, dailyRows, openedLevel] = await Promise.all([
    fetchAll<ProgressRow>(client, TABLE.PROGRESS, PROGRESS_COLUMNS, 'card_id'),
    fetchAll<DailyRow>(client, TABLE.DAILY, DAILY_COLUMNS, 'study_date'),
    fetchOpenedLevel(client),
  ]);
  return { progress: progressRows.map(toProgress), daily: dailyRows.map(toDaily), openedLevel };
}

function chunk<T>(items: T[]): T[][] {
  const chunks: T[][] = [];
  for (let start = 0; start < items.length; start += PAGE_SIZE) {
    chunks.push(items.slice(start, start + PAGE_SIZE));
  }
  return chunks;
}

/** 기기가 더 최신인 행을 서버에 덮어쓴다 */
export async function pushRemote(
  client: SupabaseClient,
  userId: string,
  data: PushData,
): Promise<void> {
  const updatedAt = new Date().toISOString();

  for (const part of chunk(data.progress)) {
    const rows = part.map((item) => ({
      user_id: userId,
      card_id: item.cardId,
      repetitions: item.repetitions,
      interval_days: item.intervalDays,
      ease_factor: item.easeFactor,
      due_date: item.dueDate,
      last_reviewed: item.lastReviewed,
      mastered: item.mastered,
      // 답한 시각을 그대로 올려야 다른 기기에서 어느 쪽이 최신인지 가릴 수 있다
      updated_at: item.updatedAt,
    }));
    const { error } = await client
      .from(TABLE.PROGRESS)
      .upsert(rows, { onConflict: 'user_id,card_id' });
    if (error) throw error;
  }

  for (const part of chunk(data.daily)) {
    const rows = part.map((item) => ({
      user_id: userId,
      study_date: item.date,
      count: item.count,
      updated_at: updatedAt,
    }));
    const { error } = await client
      .from(TABLE.DAILY)
      .upsert(rows, { onConflict: 'user_id,study_date' });
    if (error) throw error;
  }

  if (data.openedLevel !== null) {
    const { error } = await client
      .from(TABLE.STATE)
      .upsert(
        { user_id: userId, opened_level: data.openedLevel, updated_at: updatedAt },
        { onConflict: 'user_id' },
      );
    if (error) throw error;
  }
}
