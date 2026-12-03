import { Icon } from '@/components/common/Icon';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Confetti } from '@/components/common/Confetti';
import { useAppData } from '@/context/AppDataContext';
import { ALL_CARDS } from '@/data';
import { useSound } from '@/hooks/useSound';
import { useStats } from '@/hooks/useStats';
import { toDateString } from '@/lib/date';
import { SOUND } from '@/lib/sound';

interface GoalCompleteProps {
  onContinue: () => void;
}

/** 오늘 목표를 채운 순간 보여주는 화면: 오늘 익힌 카드와 연속 학습일 */
export function GoalComplete({ onContinue }: GoalCompleteProps) {
  const { progress } = useAppData();
  const { todayCount, dailyGoal, streak } = useStats();
  const today = toDateString();
  const play = useSound();

  useEffect(() => {
    play(SOUND.COMPLETE);
    // 화면이 처음 나올 때 한 번만 울린다 (play는 일부러 의존성에서 뺐다)
  }, []);

  // 오늘 답했고 복습일이 내일 이후인 카드 = 오늘 통과(헷갈려요·알아요)한 카드
  const learnedToday = ALL_CARDS.filter((card) => {
    const item = progress[card.id];
    return item !== undefined && item.lastReviewed === today && item.dueDate > today;
  });

  return (
    <section className="panel center goal-complete" aria-labelledby="goal-complete-title">
      <Confetti />
      <p className="big-emoji" aria-hidden="true">
        🎉
      </p>
      <h2 id="goal-complete-title" className="goal-complete-title">
        오늘 끝!
      </h2>
      <p>
        오늘 목표 {dailyGoal}개를 채웠어요. (오늘 {todayCount}개)
      </p>
      <p className="stat-number">
        <span className="flame"><Icon name="flame" size={26} filled /></span>
            {streak}
        <small>일 연속</small>
      </p>

      <h3 className="today-list-title">오늘 익힌 카드 {learnedToday.length}장</h3>
      <ul className="today-list">
        {learnedToday.map((card) => (
          <li key={card.id}>
            <span lang="en">{card.en}</span>
            <span className="muted">{card.ko}</span>
          </li>
        ))}
      </ul>

      <Link to="/" className="btn btn-primary btn-block">
        오늘은 여기까지
      </Link>
      <button type="button" className="btn btn-block" onClick={onContinue}>
        더 공부하기
      </button>
    </section>
  );
}
