import { Icon } from '@/components/common/Icon';
import { Link } from 'react-router-dom';
import { ProgressBar } from '@/components/common/ProgressBar';
import { LoginNotice } from '@/components/home/LoginNotice';
import { StudyCalendar } from '@/components/home/StudyCalendar';
import { useLevel } from '@/hooks/useLevel';
import { useMissions } from '@/hooks/useMissions';
import { useStats } from '@/hooks/useStats';

export function HomePage() {
  const { dueCount, todayCount, dailyGoal, streak, bestStreak, learnedCount, totalCount } =
    useStats();
  const { unlockedLevel, maxLevel, mastered, levelTotal, examReady } = useLevel();
  const { missions, completedCount } = useMissions();
  const goalReached = todayCount >= dailyGoal;

  return (
    <>
      <h1>오늘의 영어</h1>
      <LoginNotice />

      <section className="today" aria-labelledby="goal-title">
        <h2 id="goal-title">오늘 목표</h2>
        <p className="stat-number">
          {todayCount} <small>/ {dailyGoal}개</small>
        </p>
        <ProgressBar value={todayCount} max={dailyGoal} label="오늘 목표 진행률" />
        <p className="today-note">
          {goalReached ? '✔ 오늘 목표를 달성했어요!' : `${dailyGoal - todayCount}개만 더 하면 돼요.`}
        </p>
        <Link to="/study" className="btn btn-block today-start">
          {dueCount > 0 ? `복습 ${dueCount}개 시작하기` : '학습 시작하기'}
        </Link>
      </section>

      <div className="stat-grid">
        <section className="panel" aria-labelledby="due-title">
          <h2 id="due-title">오늘 복습할 카드</h2>
          <p className="stat-number">
            {dueCount}
            <small>개</small>
          </p>
        </section>
        <section className="panel" aria-labelledby="streak-title">
          <h2 id="streak-title">연속 학습</h2>
          <p className="stat-number">
            <span className="flame"><Icon name="flame" size={26} filled /></span>
            {streak}
            <small>일</small>
          </p>
          <p className="hint">최고 {bestStreak}일</p>
        </section>
      </div>

      <section className="panel" aria-labelledby="mission-title">
        <h2 id="mission-title">상황 미션</h2>
        <p className="muted">
          공항, 호텔, 회의 같은 상황을 하나씩 끝내고 도장을 모아요. (도장 {completedCount} /{' '}
          {missions.length})
        </p>
        <ProgressBar value={completedCount} max={missions.length} label="모은 도장" />
        <Link to="/missions" className="btn btn-block">
          <Icon name="map" /> 미션 하러 가기
        </Link>
      </section>

      <section className="panel" aria-labelledby="talk-title">
        <h2 id="talk-title">AI 회화</h2>
        <p className="muted">Emma와 영어로 말해 보세요. 어색한 문장은 바로 고쳐 줘요.</p>
        <Link to="/talk" className="btn btn-block">
          <Icon name="chat" /> 대화하러 가기
        </Link>
      </section>

      <section className="panel" aria-labelledby="calendar-title">
        <h2 id="calendar-title">학습 달력</h2>
        <StudyCalendar />
        <p className="hint">일주일에 하루는 쉬어도 연속 학습이 이어져요.</p>
      </section>

      <section className="panel" aria-labelledby="level-title">
        <h2 id="level-title">현재 레벨</h2>
        <p className="stat-number">
          레벨 {unlockedLevel}
          <small>/ {maxLevel}</small>
        </p>
        {unlockedLevel >= maxLevel && <p className="muted">모든 레벨이 열려 있어요.</p>}
        {examReady && (
          <>
            <ProgressBar value={mastered} max={levelTotal} label="이 레벨에서 익힌 카드" />
            <p className="muted">
              이 레벨에서 익힌 카드 {mastered} / {levelTotal}. 승급 시험은 언제든 볼 수 있고, 통과하면
              다음 레벨(레벨 {unlockedLevel + 1})이 열려요.
            </p>
            <Link to="/exam" className="btn btn-block">
              <Icon name="cap" /> 승급 시험 보기
            </Link>
          </>
        )}
      </section>

      <section className="panel" aria-labelledby="total-title">
        <h2 id="total-title">전체 진도</h2>
        <p className="muted">
          {totalCount}장 중 {learnedCount}장을 배웠어요.
        </p>
        <ProgressBar value={learnedCount} max={totalCount} label="전체 진도" />
      </section>

      <Link to="/quiz" className="btn btn-block">
        퀴즈 풀기
      </Link>
    </>
  );
}
