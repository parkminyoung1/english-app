import { useState } from 'react';
import { Flashcard } from '@/components/flashcard/Flashcard';
import type { Card } from '@/types';

interface CardPreviewProps {
  cards: Card[];
  /** 마지막 카드의 다음 버튼 글자 */
  doneLabel: string;
  onDone: () => void;
}

/** 미션에서 카드를 한 장씩 훑어본다. 복습 일정(간격 반복)은 바꾸지 않는다. */
export function CardPreview({ cards, doneLabel, onDone }: CardPreviewProps) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [answer, setAnswer] = useState('');
  const isLast = index + 1 >= cards.length;

  const handleNext = () => {
    if (isLast) {
      onDone();
      return;
    }
    setIndex(index + 1);
    setFlipped(false);
    setAnswer('');
  };

  return (
    <section>
      <p className="muted center">
        {index + 1} / {cards.length}
      </p>
      <Flashcard
        key={cards[index].id}
        card={cards[index]}
        flipped={flipped}
        answer={answer}
        onAnswerChange={setAnswer}
        onFlip={() => setFlipped(true)}
      />
      {flipped && (
        <button type="button" className="btn btn-primary btn-block" onClick={handleNext}>
          {isLast ? doneLabel : '다음'}
        </button>
      )}
    </section>
  );
}
