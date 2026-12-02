import { useAppData } from '@/context/AppDataContext';
import { DAY_STATE, buildCalendar, toDateString } from '@/lib/date';
import type { CalendarDay, DayState } from '@/lib/date';

const WEEKDAY_LABELS = ['월', '화', '수', '목', '금', '토', '일'];

/** 색만으로 구분하지 않도록 기호도 함께 보여준다 */
const STATE_MARK: Record<DayState, string> = {
  goal: '✔',
  studied: '●',
  none: '',
  future: '',
};

function describeDay(day: CalendarDay): string {
  const [, month] = day.date.split('-').map(Number);
  const prefix = `${month}월 ${day.dayOfMonth}일${day.isToday ? ' (오늘)' : ''}`;
  if (day.state === DAY_STATE.GOAL) return `${prefix}: ${day.count}개, 목표 달성`;
  if (day.state === DAY_STATE.STUDIED) return `${prefix}: ${day.count}개 학습`;
  if (day.state === DAY_STATE.FUTURE) return prefix;
  return `${prefix}: 학습 안 함`;
}

/** 최근 몇 주 동안 학습한 날을 칸으로 보여준다 */
export function StudyCalendar() {
  const { daily, settings } = useAppData();
  const weeks = buildCalendar(daily, toDateString(), settings.dailyGoal);

  return (
    <>
      <table className="calendar">
        <caption className="sr-only">최근 {weeks.length}주 학습 기록</caption>
        <thead>
          <tr>
            {WEEKDAY_LABELS.map((label) => (
              <th key={label} scope="col">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0].date}>
              {week.map((day) => (
                <td key={day.date}>
                  <span
                    className={`day day-${day.state}${day.isToday ? ' day-today' : ''}`}
                    aria-label={describeDay(day)}
                    role="img"
                  >
                    <span className="day-number">{day.dayOfMonth}</span>
                    <span className="day-mark">{STATE_MARK[day.state]}</span>
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="hint calendar-legend">
        <span>✔ 목표 달성</span>
        <span>● 학습함</span>
      </p>
    </>
  );
}
