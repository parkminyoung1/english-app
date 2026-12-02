import { useState } from 'react';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import { ChoiceQuiz } from '@/components/quiz/ChoiceQuiz';
import { QuizRound } from '@/components/quiz/QuizRound';
import { WordOrderQuiz } from '@/components/quiz/WordOrderQuiz';
import { useLevel } from '@/hooks/useLevel';
import { QUIZ_TYPE, QUIZ_TYPE_LABEL, buildChoiceQuestions, buildOrderQuestions } from '@/lib/quiz';
import type { ChoiceQuestion, OrderQuestion, QuizType } from '@/lib/quiz';
import type { Card } from '@/types';
import {
  ALL_LEVELS,
  CATEGORY_FILTER_OPTIONS,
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

type ActiveRound =
  | { type: typeof QUIZ_TYPE.ORDER; questions: OrderQuestion[] }
  | { type: typeof QUIZ_TYPE.MEANING | typeof QUIZ_TYPE.LISTENING; questions: ChoiceQuestion[] };

function startRound(type: QuizType, pool: Card[]): ActiveRound {
  if (type === QUIZ_TYPE.ORDER) {
    return { type, questions: buildOrderQuestions(pool.filter((card) => card.kind === 'sentence')) };
  }
  return { type, questions: buildChoiceQuestions(pool.filter((card) => card.kind === 'word')) };
}

export function QuizPage() {
  const { cards: unlockedCards, unlockedLevel } = useLevel();
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [level, setLevel] = useState<LevelFilter>(ALL_LEVELS);
  const [round, setRound] = useState<ActiveRound | null>(null);

  const pool = unlockedCards.filter(
    (card) => matchesCategory(card, category) && matchesLevel(card, level),
  );

  const handleExit = () => setRound(null);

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
          <SegmentedControl
            label="레벨"
            options={levelFilterOptions(unlockedLevel)}
            value={level}
            onChange={setLevel}
          />
        )}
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
        <h1>{QUIZ_TYPE_LABEL[round.type]}</h1>
        <button type="button" className="btn btn-small" onClick={handleExit}>
          그만하기
        </button>
      </div>
      {round.type === QUIZ_TYPE.ORDER ? (
        <QuizRound
          questions={round.questions}
          onExit={handleExit}
          renderQuestion={(question, onDone) => <WordOrderQuiz question={question} onDone={onDone} />}
        />
      ) : (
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
