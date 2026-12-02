import { useState } from 'react';
import type { ReactNode } from 'react';
import { ProgressBar } from '@/components/common/ProgressBar';

interface QuizRoundProps<Q> {
  questions: Q[];
  /** 문제 한 개를 그린다. 풀이가 끝나면 onDone(정답 여부)을 부른다. */
  renderQuestion: (question: Q, onDone: (correct: boolean) => void) => ReactNode;
  onExit: () => void;
}

/** 문제 여러 개를 차례로 내고 마지막에 점수를 보여준다 */
export function QuizRound<Q>({ questions, renderQuestion, onExit }: QuizRoundProps<Q>) {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);

  const handleDone = (correct: boolean) => {
    if (correct) setScore((prev) => prev + 1);
    setIndex((prev) => prev + 1);
  };

  if (index >= questions.length) {
    return (
      <section className="panel center">
        <p className="big-emoji" aria-hidden="true">
          🏁
        </p>
        <h2>
          {questions.length}문제 중 {score}문제 정답
        </h2>
        <button type="button" className="btn btn-primary btn-block" onClick={onExit}>
          퀴즈 고르기로
        </button>
      </section>
    );
  }

  return (
    <section>
      <p className="muted center">
        {index + 1} / {questions.length}
      </p>
      <ProgressBar value={index} max={questions.length} label="퀴즈 진행" />
      <div key={index}>{renderQuestion(questions[index], handleDone)}</div>
    </section>
  );
}
