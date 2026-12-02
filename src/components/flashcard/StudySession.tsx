import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppData } from '@/context/AppDataContext';
import { useSound } from '@/hooks/useSound';
import { isMeaningMatch, suggestGrade } from '@/lib/answer';
import { toDateString } from '@/lib/date';
import { GRADE } from '@/lib/sm2';
import { SOUND } from '@/lib/sound';
import type { Grade } from '@/lib/sm2';
import { buildStudyQueue } from '@/lib/study';
import type { Card } from '@/types';
import { Flashcard } from './Flashcard';
import { GoalComplete } from './GoalComplete';
import { GradeButtons } from './GradeButtons';

interface StudySessionProps {
  cards: Card[];
}

/** 한 번의 학습 묶음. 모드·분류가 바뀌면 key로 새로 만들어진다. */
export function StudySession({ cards }: StudySessionProps) {
  const { progress, daily, settings, gradeCard } = useAppData();
  const [queue, setQueue] = useState<Card[]>(() => buildStudyQueue(cards, progress, toDateString()));
  const [total] = useState(queue.length);
  const [flipped, setFlipped] = useState(false);
  const [answer, setAnswer] = useState('');
  const play = useSound();
  const [saving, setSaving] = useState(false);
  const [goalJustReached, setGoalJustReached] = useState(false);

  const handleGrade = async (grade: Grade) => {
    const [current, ...rest] = queue;
    const countBefore = daily[toDateString()] ?? 0;
    setSaving(true);
    await gradeCard(current.id, grade);
    setSaving(false);
    // 이번 답으로 오늘 목표를 막 채웠으면 완료 화면을 보여준다 ('몰라요'는 학습량에 세지 않는다)
    if (grade !== GRADE.AGAIN && countBefore + 1 === settings.dailyGoal) {
      setGoalJustReached(true);
    }
    // '몰라요'는 맨 뒤로 보내 이번 학습 안에서 다시 본다
    setQueue(grade === GRADE.AGAIN ? [...rest, current] : rest);
    setFlipped(false);
    setAnswer('');
  };

  const handleFlip = () => {
    setFlipped(true);
    // 답을 써 봤을 때만 맞았는지 소리로 알려 준다
    if (answer.trim() !== '') {
      play(isMeaningMatch(answer, queue[0].ko) ? SOUND.CORRECT : SOUND.WRONG);
    }
  };

  const handleMore = () => {
    setQueue(buildStudyQueue(cards, progress, toDateString()));
    setFlipped(false);
    setAnswer('');
  };

  if (goalJustReached) {
    return <GoalComplete onContinue={() => setGoalJustReached(false)} />;
  }

  if (queue.length === 0) {
    const hasMore = buildStudyQueue(cards, progress, toDateString()).length > 0;
    return (
      <section className="panel center">
        <p className="big-emoji" aria-hidden="true">
          🎉
        </p>
        <h2>{total > 0 ? '이번 학습을 마쳤어요!' : '지금 학습할 카드가 없어요'}</h2>
        <p className="muted">
          {hasMore ? '새 카드를 더 배울 수 있어요.' : '이 묶음의 카드는 모두 배웠어요. 복습일에 다시 나와요.'}
        </p>
        {hasMore && (
          <button type="button" className="btn btn-primary btn-block" onClick={handleMore}>
            새 카드 더 배우기
          </button>
        )}
        <Link to="/" className="btn btn-block">
          홈으로
        </Link>
      </section>
    );
  }

  return (
    <section>
      <p className="muted center">남은 카드 {queue.length}장</p>
      <Flashcard
        card={queue[0]}
        flipped={flipped}
        answer={answer}
        onAnswerChange={setAnswer}
        onFlip={handleFlip}
      />
      {flipped && (
        <GradeButtons
          disabled={saving}
          suggested={suggestGrade(answer, queue[0].ko)}
          onGrade={handleGrade}
        />
      )}
    </section>
  );
}
