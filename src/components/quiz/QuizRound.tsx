import { Icon } from '@/components/common/Icon';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Confetti } from '@/components/common/Confetti';
import { ProgressBar } from '@/components/common/ProgressBar';
import { useSound } from '@/hooks/useSound';
import { SOUND } from '@/lib/sound';

interface QuizRoundProps<Q> {
  questions: Q[];
  /** 문제 한 개를 그린다. 풀이가 끝나면 onDone(정답 여부)을 부른다. */
  renderQuestion: (question: Q, onDone: (correct: boolean) => void) => ReactNode;
  onExit: () => void;
  exitLabel?: string;
  /** 틀린 문제 없이 끝났을 때 (다시 풀어서 모두 맞힌 경우도 포함) */
  onAllCorrect?: () => void;
  /** 문제 하나를 풀 때마다 */
  onAnswer?: (question: Q, correct: boolean) => void;
  /** 결과 화면에 덧붙일 안내 */
  resultNote?: ReactNode;
}

/** 이 횟수 이상 연속으로 맞히면 연속 정답을 알려 준다 */
const COMBO_MIN = 3;

/** 문제 여러 개를 차례로 내고 마지막에 점수를 보여준다. 틀린 문제만 다시 풀 수 있다. */
export function QuizRound<Q>({
  questions,
  renderQuestion,
  onExit,
  exitLabel = '퀴즈 고르기로',
  onAllCorrect,
  onAnswer,
  resultNote,
}: QuizRoundProps<Q>) {
  const play = useSound();
  // 틀린 문제만 다시 풀 때는 active가 틀린 문제 목록으로 바뀐다
  const [active, setActive] = useState(questions);
  const [attempt, setAttempt] = useState(0);
  const [index, setIndex] = useState(0);
  const [wrong, setWrong] = useState<Q[]>([]);
  const [combo, setCombo] = useState(0);
  const score = active.length - wrong.length;

  const handleDone = (correct: boolean) => {
    onAnswer?.(active[index], correct);
    const nextWrong = correct ? wrong : [...wrong, active[index]];
    setWrong(nextWrong);
    setCombo(correct ? combo + 1 : 0);
    setIndex(index + 1);
    if (index + 1 >= active.length && nextWrong.length === 0) {
      play(SOUND.COMPLETE);
      onAllCorrect?.();
    }
  };

  const handleRetryWrong = () => {
    setActive(wrong);
    setWrong([]);
    setIndex(0);
    setCombo(0);
    setAttempt((prev) => prev + 1);
  };

  if (index >= active.length) {
    const perfect = wrong.length === 0;
    return (
      <section className="panel center">
        {perfect && <Confetti />}
        <p className="big-emoji" aria-hidden="true">
          🏁
        </p>
        <h2>
          {active.length}문제 중 {score}문제 정답
        </h2>
        {resultNote && <p className="muted">{resultNote}</p>}
        {perfect ? (
          <>
            <p className="result-correct">✔ 모두 맞혔어요!</p>
            <button type="button" className="btn btn-primary btn-block" onClick={onExit}>
              {exitLabel}
            </button>
          </>
        ) : (
          <>
            <p className="muted">틀린 문제만 한 번 더 풀어 보세요.</p>
            <button type="button" className="btn btn-primary btn-block" onClick={handleRetryWrong}>
              틀린 {wrong.length}문제 다시 풀기
            </button>
            <button type="button" className="btn btn-block" onClick={onExit}>
              {exitLabel}
            </button>
          </>
        )}
      </section>
    );
  }

  return (
    <section>
      <p className="muted center">
        {attempt > 0 && '다시 풀기 · '}
        {index + 1} / {active.length}
      </p>
      <ProgressBar value={index} max={active.length} label="퀴즈 진행" />
      {combo >= COMBO_MIN && (
        <p key={combo} className="combo" role="status">
          <Icon name="flame" /> {combo}연속 정답!
        </p>
      )}
      <div key={`${attempt}-${index}`}>{renderQuestion(active[index], handleDone)}</div>
    </section>
  );
}
