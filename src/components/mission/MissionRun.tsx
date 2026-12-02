import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Confetti } from '@/components/common/Confetti';
import { ChoiceQuiz } from '@/components/quiz/ChoiceQuiz';
import { QuizRound } from '@/components/quiz/QuizRound';
import { WordOrderQuiz } from '@/components/quiz/WordOrderQuiz';
import { useLevel } from '@/hooks/useLevel';
import { buildMissionQuestions } from '@/lib/mission';
import type { Mission } from '@/lib/mission';
import { CardPreview } from './CardPreview';

const STEP = {
  WORDS: 'words',
  SENTENCES: 'sentences',
  QUIZ: 'quiz',
  DONE: 'done',
} as const;

type Step = (typeof STEP)[keyof typeof STEP];

const STEP_LABEL: Record<Step, string> = {
  words: '단어 익히기',
  sentences: '문장 익히기',
  quiz: '퀴즈로 확인',
  done: '완료',
};

interface MissionRunProps {
  mission: Mission;
  alreadyDone: boolean;
  /** 퀴즈를 모두 맞혀 도장을 받을 때 */
  onComplete: () => void;
  onExit: () => void;
}

/** 미션 하나를 단어 → 문장 → 퀴즈 순서로 진행한다 */
export function MissionRun({ mission, alreadyDone, onComplete, onExit }: MissionRunProps) {
  const { cards } = useLevel();
  const steps: Step[] = [
    ...(mission.words.length > 0 ? [STEP.WORDS] : []),
    STEP.SENTENCES,
    STEP.QUIZ,
  ];
  const [step, setStep] = useState<Step>(steps[0]);
  // 시작할 때 이미 도장이 있었는지 기억한다 (완료하는 순간 값이 바뀌어 문구가 달라지지 않게)
  const [wasDone] = useState(alreadyDone);
  // 문제는 한 번만 만든다 (다시 그릴 때마다 보기가 섞이지 않게)
  const [questions] = useState(() =>
    buildMissionQuestions(
      mission,
      cards.filter((card) => card.kind === 'word'),
    ),
  );

  const handleAllCorrect = () => {
    onComplete();
    setStep(STEP.DONE);
  };

  if (step === STEP.DONE) {
    return (
      <section className="panel center">
        <Confetti />
        <p className="stamp stamp-done stamp-large" aria-hidden="true">
          {mission.icon}
        </p>
        <h1>{mission.title} 완료!</h1>
        <p className="muted">
          {wasDone ? '다시 해도 잘하시네요.' : '도장을 받았어요.'} 단어 {mission.words.length}개,
          문장 {mission.sentences.length}개를 익혔어요.
        </p>
        <button type="button" className="btn btn-primary btn-block" onClick={onExit}>
          다른 미션 보기
        </button>
        <Link to="/" className="btn btn-block">
          홈으로
        </Link>
      </section>
    );
  }

  return (
    <>
      <div className="page-head">
        <h1>
          <span aria-hidden="true">{mission.icon}</span> {mission.title}
        </h1>
        <button type="button" className="btn btn-small" onClick={onExit}>
          그만하기
        </button>
      </div>
      <p className="muted" role="status">
        {steps.indexOf(step) + 1} / {steps.length}단계 · {STEP_LABEL[step]}
      </p>

      {step === STEP.WORDS && (
        <CardPreview
          key={STEP.WORDS}
          cards={mission.words}
          doneLabel="문장으로 넘어가기"
          onDone={() => setStep(STEP.SENTENCES)}
        />
      )}
      {step === STEP.SENTENCES && (
        <CardPreview
          key={STEP.SENTENCES}
          cards={mission.sentences}
          doneLabel="퀴즈 풀기"
          onDone={() => setStep(STEP.QUIZ)}
        />
      )}
      {step === STEP.QUIZ && (
        <QuizRound
          questions={questions}
          exitLabel="미션 목록으로"
          onExit={onExit}
          onAllCorrect={handleAllCorrect}
          renderQuestion={(item, onDone) =>
            item.kind === 'choice' ? (
              <ChoiceQuiz question={item.question} listening={false} onDone={onDone} />
            ) : (
              <WordOrderQuiz question={item.question} onDone={onDone} />
            )
          }
        />
      )}
    </>
  );
}
