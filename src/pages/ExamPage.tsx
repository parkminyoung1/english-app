import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Confetti } from '@/components/common/Confetti';
import { ChoiceQuiz } from '@/components/quiz/ChoiceQuiz';
import { QuizRound } from '@/components/quiz/QuizRound';
import { WordOrderQuiz } from '@/components/quiz/WordOrderQuiz';
import { useAppData } from '@/context/AppDataContext';
import { useLevel } from '@/hooks/useLevel';
import { useSound } from '@/hooks/useSound';
import { buildCheckQuestions } from '@/lib/checkup';
import { EXAM_SIZE, examPassCount, isExamPassed, isMastered } from '@/lib/level';
import type { MissionQuestion } from '@/lib/mission';
import { GRADE } from '@/lib/sm2';
import { SOUND } from '@/lib/sound';

/** 시험을 시작한 순간의 레벨과 문제. 시험 도중 익힌 카드 수가 바뀌어도 흔들리지 않게 따로 담아 둔다. */
interface Exam {
  level: number;
  questions: MissionQuestion[];
}

interface ExamResult {
  level: number;
  total: number;
  correct: number;
}

export function ExamPage() {
  const { progress, gradeCard, updateSettings } = useAppData();
  const { cards, unlockedLevel, maxLevel, mastered, levelTotal } = useLevel();
  const play = useSound();
  const [exam, setExam] = useState<Exam | null>(null);
  const [answered, setAnswered] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [result, setResult] = useState<ExamResult | null>(null);

  const handleStart = () => {
    // 익힌 카드 수와 상관없이 볼 수 있으므로, 아직 안 본 카드도 문제로 나온다
    const pool = cards.filter((card) => card.level === unlockedLevel);
    const wordPool = cards.filter((card) => card.kind === 'word');
    setAnswered(0);
    setWrong(0);
    setResult(null);
    setExam({ level: unlockedLevel, questions: buildCheckQuestions(pool, wordPool, EXAM_SIZE) });
  };

  const handleAnswer = (item: MissionQuestion, correct: boolean) => {
    if (exam === null) return;
    const nextWrong = correct ? wrong : wrong + 1;
    // 익힌 카드를 틀리면 익힌 카드에서 빠지고 오늘 다시 공부할 카드가 된다.
    // 아직 공부하지 않은 카드는 틀려도 그대로 새 카드로 남는다.
    const { id } = item.question.target;
    if (!correct && isMastered(progress[id])) void gradeCard(id, GRADE.AGAIN);
    setWrong(nextWrong);
    setAnswered(answered + 1);

    const total = exam.questions.length;
    if (answered + 1 < total) return;
    const score = total - nextWrong;
    if (isExamPassed(score, total)) {
      void updateSettings({ openedLevel: exam.level + 1 });
      // 모두 맞혔을 때는 퀴즈 쪽에서 이미 완료 소리를 낸다
      if (nextWrong > 0) play(SOUND.COMPLETE);
    }
    setResult({ level: exam.level, total, correct: score });
    setExam(null);
  };

  if (result !== null) {
    const passed = isExamPassed(result.correct, result.total);
    return (
      <>
        <h1>승급 시험</h1>
        <section className="panel center">
          {passed && <Confetti />}
          <p className="big-emoji" aria-hidden="true">
            {passed ? '🎓' : '💪'}
          </p>
          <h2>
            {result.total}문제 중 {result.correct}문제 정답
          </h2>
          {passed ? (
            <>
              <p className="result-correct">✔ 합격! 다음 레벨(레벨 {result.level + 1})이 열렸어요.</p>
              <p className="muted">한 번 열린 레벨은 다시 닫히지 않아요.</p>
              <Link to="/study" className="btn btn-primary btn-block">
                레벨 {result.level + 1} 공부하러 가기
              </Link>
            </>
          ) : (
            <>
              <p className="result-wrong">
                ✘ 아쉬워요. {examPassCount(result.total)}문제 이상 맞혀야 합격이에요.
              </p>
              <p className="muted">
                틀린 카드 중 익혔던 카드는 다시 공부할 카드가 됐어요. 학습을 더 한 뒤 또 도전해
                보세요.
              </p>
              <Link to="/study" className="btn btn-primary btn-block">
                공부하러 가기
              </Link>
            </>
          )}
          <Link to="/" className="btn btn-block">
            홈으로
          </Link>
        </section>
      </>
    );
  }

  if (exam !== null) {
    return (
      <>
        <div className="page-head">
          <h1>승급 시험</h1>
          <button type="button" className="btn btn-small" onClick={() => setExam(null)}>
            그만하기
          </button>
        </div>
        <QuizRound
          questions={exam.questions}
          onExit={() => setExam(null)}
          onAnswer={handleAnswer}
          renderQuestion={(item, onDone) =>
            item.kind === 'choice' ? (
              <ChoiceQuiz question={item.question} listening={false} onDone={onDone} />
            ) : (
              <WordOrderQuiz question={item.question} onDone={onDone} />
            )
          }
        />
      </>
    );
  }

  return (
    <>
      <h1>승급 시험</h1>
      <section className="panel">
        {unlockedLevel >= maxLevel && <p className="muted">모든 레벨이 열려 있어요.</p>}
        {unlockedLevel < maxLevel && (
          <>
            <h2>
              레벨 {unlockedLevel} → {unlockedLevel + 1}
            </h2>
            <p className="muted">
              레벨 {unlockedLevel} 카드 {levelTotal}장 중 {EXAM_SIZE}문제를 무작위로 내요.{' '}
              {examPassCount(EXAM_SIZE)}문제 이상 맞히면 다음 레벨(레벨 {unlockedLevel + 1})이 열려요.
            </p>
            <p className="muted">
              아직 공부하지 않은 카드도 나와요. 익힌 카드를 틀리면 익힌 카드에서 빠지고 다시 공부할
              카드가 돼요. 떨어져도 몇 번이든 다시 볼 수 있어요.
            </p>
            <p className="hint">
              지금 이 레벨에서 익힌 카드는 {mastered} / {levelTotal}장이에요.
            </p>
            <button type="button" className="btn btn-primary btn-block" onClick={handleStart}>
              시험 시작하기
            </button>
          </>
        )}
        <Link to="/" className="btn btn-block">
          홈으로
        </Link>
      </section>
    </>
  );
}
