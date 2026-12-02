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

/**
 * 연속 학습일. 오늘 아직 학습하지 않았으면 어제까지의 연속일을 유지해서 보여준다.
 */
export function calcStreak(daily: Record<string, number>, today: string): number {
  const studied = (date: string) => (daily[date] ?? 0) > 0;
  let cursor = studied(today) ? today : addDays(today, -1);
  let streak = 0;
  while (studied(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}
