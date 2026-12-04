import type { FormEvent } from 'react';
import { SpeakButton } from '@/components/common/SpeakButton';
import { isMeaningMatch } from '@/lib/answer';
import { CATEGORY_LABEL, SITUATION_LABEL } from '@/types';
import type { Card } from '@/types';

interface FlashcardProps {
  card: Card;
  flipped: boolean;
  /** 뜻을 보기 전에 써 본 답 (단어 카드만, 비워 둘 수 있다) */
  answer: string;
  onAnswerChange: (answer: string) => void;
  onFlip: () => void;
}

export function Flashcard({ card, flipped, answer, onAnswerChange, onFlip }: FlashcardProps) {
  const topic = card.situation
    ? `${CATEGORY_LABEL[card.category]} · ${SITUATION_LABEL[card.situation]}`
    : CATEGORY_LABEL[card.category];
  const tag = `레벨 ${card.level} · ${topic}`;
  // 문장 뜻은 길고 표현이 여러 가지라 입력칸을 두지 않는다
  const canType = card.kind === 'word';
  const typed = answer.trim();
  const matched = isMeaningMatch(answer, card.ko);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onFlip();
  };

  return (
    <article className="flashcard">
      <p className="tag">{tag}</p>
      <p className={card.kind === 'word' ? 'card-en card-en-word' : 'card-en'} lang="en">
        <span className="marker">{card.en}</span>
      </p>
      <SpeakButton text={card.en} />

      {flipped ? (
        <div className="card-back">
          <p className="card-ko">{card.ko}</p>
          {typed !== '' && (
            <p className={matched ? 'result-correct' : 'result-wrong'} role="status">
              {matched ? '✔ 맞았어요' : '✘ 달라요'} · 내가 쓴 답: {typed}
            </p>
          )}
          {card.example && (
            <div className="card-example">
              <p lang="en">{card.example}</p>
              <p className="muted">{card.exampleKo}</p>
              <SpeakButton text={card.example} label="예문 듣기" />
            </div>
          )}
          {card.tip && (
            <aside className="card-tip" aria-label="원어민 팁">
              <p className="card-tip-title">원어민 팁</p>
              <p>{card.tip}</p>
            </aside>
          )}
        </div>
      ) : (
        <form className="answer-form" onSubmit={handleSubmit}>
          {canType && (
            <>
              <label htmlFor="meaning-answer">뜻을 써 보세요 (안 써도 돼요)</label>
              <input
                id="meaning-answer"
                type="text"
                lang="ko"
                autoComplete="off"
                enterKeyHint="done"
                maxLength={40}
                value={answer}
                onChange={(event) => onAnswerChange(event.target.value)}
              />
            </>
          )}
          <button type="submit" className="btn btn-primary btn-block">
            뜻 보기
          </button>
        </form>
      )}
    </article>
  );
}
