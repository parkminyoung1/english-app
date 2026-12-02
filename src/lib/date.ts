const MS_PER_DAY = 24 * 60 * 60 * 1000;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** 기기 현지 시간 기준 YYYY-MM-DD */
export function toDateString(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function toUtcMs(dateString: string): number {
  const [year, month, day] = dateString.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

export function addDays(dateString: string, days: number): string {
  const date = new Date(toUtcMs(dateString) + days * MS_PER_DAY);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** 쉬는 날을 한 번 쓴 뒤, 다음 쉬는 날을 쓰기까지 필요한 학습 일수 (7일에 하루 쉴 수 있다) */
const STUDY_DAYS_BETWEEN_RESTS = 6;

function isStudied(daily: Record<string, number>, date: string): boolean {
  return (daily[date] ?? 0) > 0;
}

/**
 * end 날짜에서 끝나는 연속 학습일. 학습한 날만 센다.
 * 하루 빠진 날은 '쉬는 날'로 봐주되, 7일에 한 번만이고 그 전날은 학습했어야 한다.
 */
export function streakEndingAt(daily: Record<string, number>, end: string): number {
  let cursor = end;
  let streak = 0;
  let studiedSinceRest = STUDY_DAYS_BETWEEN_RESTS;
  for (;;) {
    if (isStudied(daily, cursor)) {
      streak += 1;
      studiedSinceRest += 1;
    } else if (
      studiedSinceRest >= STUDY_DAYS_BETWEEN_RESTS &&
      isStudied(daily, addDays(cursor, -1))
    ) {
      studiedSinceRest = 0;
    } else {
      return streak;
    }
    cursor = addDays(cursor, -1);
  }
}

/**
 * 연속 학습일. 오늘 아직 학습하지 않았으면 어제까지의 연속일을 유지해서 보여준다.
 */
export function calcStreak(daily: Record<string, number>, today: string): number {
  return streakEndingAt(daily, isStudied(daily, today) ? today : addDays(today, -1));
}

/** 지금까지의 최고 연속 학습일 */
export function bestStreak(daily: Record<string, number>): number {
  return Object.keys(daily)
    .filter((date) => isStudied(daily, date))
    .reduce((best, date) => Math.max(best, streakEndingAt(daily, date)), 0);
}

export const DAY_STATE = {
  GOAL: 'goal',
  STUDIED: 'studied',
  NONE: 'none',
  FUTURE: 'future',
} as const;

export type DayState = (typeof DAY_STATE)[keyof typeof DAY_STATE];

export interface CalendarDay {
  date: string;
  dayOfMonth: number;
  count: number;
  state: DayState;
  isToday: boolean;
}

const DAYS_PER_WEEK = 7;
export const CALENDAR_WEEKS = 5;

function dayState(date: string, count: number, today: string, goal: number): DayState {
  if (date > today) return DAY_STATE.FUTURE;
  if (count >= goal) return DAY_STATE.GOAL;
  return count > 0 ? DAY_STATE.STUDIED : DAY_STATE.NONE;
}

/** 이번 주를 마지막 줄로 하는 최근 몇 주의 달력 (월요일 시작) */
export function buildCalendar(
  daily: Record<string, number>,
  today: string,
  goal: number,
  weeks: number = CALENDAR_WEEKS,
): CalendarDay[][] {
  // getUTCDay: 일요일 0 → 월요일을 0으로 옮긴다
  const mondayOffset = (new Date(toUtcMs(today)).getUTCDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK;
  const start = addDays(today, -mondayOffset - DAYS_PER_WEEK * (weeks - 1));

  return Array.from({ length: weeks }, (_, week) =>
    Array.from({ length: DAYS_PER_WEEK }, (_, day) => {
      const date = addDays(start, week * DAYS_PER_WEEK + day);
      const count = daily[date] ?? 0;
      return {
        date,
        dayOfMonth: Number(date.slice(-2)),
        count,
        state: dayState(date, count, today, goal),
        isToday: date === today,
      };
    }),
  );
}
