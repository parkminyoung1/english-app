import { useState } from 'react';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import { SelectField } from '@/components/common/SelectField';
import { ChoiceQuiz } from '@/components/quiz/ChoiceQuiz';
import { QuizRound } from '@/components/quiz/QuizRound';
import { WordOrderQuiz } from '@/components/quiz/WordOrderQuiz';
import { useAppData } from '@/context/AppDataContext';
import { useLevel } from '@/hooks/useLevel';
import { CHECK_SIZES, buildCheckQuestions } from '@/lib/checkup';
import { isMastered } from '@/lib/level';
import type { MissionQuestion } from '@/lib/mission';
import { QUIZ_TYPE, QUIZ_TYPE_LABEL, buildChoiceQuestions, buildOrderQuestions } from '@/lib/quiz';
import type { ChoiceQuestion, OrderQuestion, QuizType } from '@/lib/quiz';
import { GRADE } from '@/lib/sm2';
import type { Card } from '@/types';
import {
  CATEGORY_FILTER_OPTIONS,
  defaultLevelFilter,
  levelFilterOptions,
  matchesCategory,
  matchesLevel,
} from './categoryFilter';
import type { CategoryFilter, LevelFilter } from './categoryFilter';

const QUIZ_HINT: Record<QuizType, string> = {
  meaning: '영어 단어를 보고 뜻을 골라요',
  listening: '발음을 듣고 뜻을 골라요',
  order: '단어를 눌러 문장을 완성해요',
};

const QUIZ_TYPES: QuizType[] = [QUIZ_TYPE.MEANING, QUIZ_TYPE.LISTENING, QUIZ_TYPE.ORDER];

const CHECK = 'check';
const CHECK_TITLE = '익힌 카드 확인';

type ActiveRound =
  | { type: typeof QUIZ_TYPE.ORDER; questions: OrderQuestion[] }
  | { type: typeof QUIZ_TYPE.MEANING | typeof QUIZ_TYPE.LISTENING; questions: ChoiceQuestion[] }
  | { type: typeof CHECK; questions: MissionQuestion[] };

function startRound(type: QuizType, pool: Card[]): ActiveRound {
  if (type === QUIZ_TYPE.ORDER) {
    return { type, questions: buildOrderQuestions(pool.filter((card) => card.kind === 'sentence')) };
  }
  return { type, questions: buildChoiceQuestions(pool.filter((card) => card.kind === 'word')) };
}

export function QuizPage() {
  const { progress, gradeCard } = useAppData();
  const { cards: unlockedCards, unlockedLevel } = useLevel();
  const [category, setCategory] = useState<CategoryFilter>('all');
  /** 직접 고른 레벨. 고르기 전에는 열려 있는 가장 높은 레벨을 본다. */
  const [pickedLevel, setPickedLevel] = useState<LevelFilter | null>(null);
  const level = pickedLevel ?? defaultLevelFilter(unlockedLevel);
  const [round, setRound] = useState<ActiveRound | null>(null);
  /** 익힌 카드 확인에서 틀려서 익힌 카드에서 빠진 카드 */
  const [dropped, setDropped] = useState<string[]>([]);

  const pool = unlockedCards.filter(
    (card) => matchesCategory(card, category) && matchesLevel(card, level),
  );
  const mastered = pool.filter((card) => isMastered(progress[card.id]));
  // 익힌 카드가 모자라면 있는 만큼만 내므로, 같은 숫자의 버튼이 두 개 생기지 않게 한다
  const checkSizes = [...new Set(CHECK_SIZES.map((count) => Math.min(count, mastered.length)))];

  const handleExit = () => setRound(null);

  const handleStartCheck = (count: number) => {
    const wordPool = unlockedCards.filter((card) => card.kind === 'word');
    setDropped([]);
    setRound({ type: CHECK, questions: buildCheckQuestions(mastered, wordPool, count) });
  };

  const handleCheckAnswer = (item: MissionQuestion, correct: boolean) => {
    if (correct) return;
    const { id } = item.question.target;
    // 틀린 카드는 '몰라요'로 답한 것과 똑같이 처리한다: 익힌 카드에서 빠지고 오늘 다시 공부할 카드가 된다
    void gradeCard(id, GRADE.AGAIN);
    setDropped((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  if (round === null) {
    return (
      <>
        <h1>퀴즈</h1>
        <SegmentedControl
          label="분야"
          options={CATEGORY_FILTER_OPTIONS}
          value={category}
          onChange={setCategory}
        />
        {unlockedLevel > 1 && (
          <SelectField
            id="level-filter"
            label="레벨"
            options={levelFilterOptions(unlockedLevel)}
            value={level}
            onChange={setPickedLevel}
          />
        )}

        <section className="panel" aria-labelledby="check-title">
          <h2 id="check-title">{CHECK_TITLE}</h2>
          <p className="muted">
            익힌 카드 {mastered.length}장에서 무작위로 뽑아요. 틀린 카드는 익힌 카드에서 빠지고, 다시
            공부할 카드가 돼요.
          </p>
          {mastered.length === 0 ? (
            <p className="hint">
              아직 익힌 카드가 없어요. 학습에서 ‘알아요’로 답하면 익힌 카드가 돼요.
            </p>
          ) : (
            <div className="check-sizes">
              {checkSizes.map((count) => (
                <button
                  key={count}
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleStartCheck(count)}
                >
                  {count}문제
                </button>
              ))}
            </div>
          )}
        </section>

        <div className="quiz-menu">
          {QUIZ_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              className="btn quiz-menu-item"
              onClick={() => setRound(startRound(type, pool))}
            >
              <strong>{QUIZ_TYPE_LABEL[type]}</strong>
              <small>{QUIZ_HINT[type]}</small>
            </button>
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      <div className="page-head">
        <h1>{round.type === CHECK ? CHECK_TITLE : QUIZ_TYPE_LABEL[round.type]}</h1>
        <button type="button" className="btn btn-small" onClick={handleExit}>
          그만하기
        </button>
      </div>
      {round.type === CHECK && (
        <QuizRound
          questions={round.questions}
          onExit={handleExit}
          onAnswer={handleCheckAnswer}
          resultNote={
            dropped.length > 0
              ? `${dropped.length}장이 익힌 카드에서 빠졌어요. 학습이나 모르는 단어 탭에서 다시 공부할 수 있어요.`
              : '뽑힌 카드를 모두 기억하고 있어요.'
          }
          renderQuestion={(item, onDone) =>
            item.kind === 'choice' ? (
              <ChoiceQuiz question={item.question} listening={false} onDone={onDone} />
            ) : (
              <WordOrderQuiz question={item.question} onDone={onDone} />
            )
          }
        />
      )}
      {round.type === QUIZ_TYPE.ORDER && (
        <QuizRound
          questions={round.questions}
          onExit={handleExit}
          renderQuestion={(question, onDone) => <WordOrderQuiz question={question} onDone={onDone} />}
        />
      )}
      {(round.type === QUIZ_TYPE.MEANING || round.type === QUIZ_TYPE.LISTENING) && (
        <QuizRound
          questions={round.questions}
          onExit={handleExit}
          renderQuestion={(question, onDone) => (
            <ChoiceQuiz
              question={question}
              listening={round.type === QUIZ_TYPE.LISTENING}
              onDone={onDone}
            />
          )}
        />
      )}
    </>
  );
}
