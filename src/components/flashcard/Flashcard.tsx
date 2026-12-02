import { SpeakButton } from '@/components/common/SpeakButton';
import { CATEGORY_LABEL, SITUATION_LABEL } from '@/types';
import type { Card } from '@/types';

interface FlashcardProps {
  card: Card;
  flipped: boolean;
  onFlip: () => void;
}

export function Flashcard({ card, flipped, onFlip }: FlashcardProps) {
  const topic = card.situation
    ? `${CATEGORY_LABEL[card.category]} · ${SITUATION_LABEL[card.situation]}`
    : CATEGORY_LABEL[card.category];
  const tag = `레벨 ${card.level} · ${topic}`;

  return (
    <article className="flashcard">
      <p className="tag">{tag}</p>
      <p className={card.kind === 'word' ? 'card-en card-en-word' : 'card-en'} lang="en">
        {card.en}
      </p>
      <SpeakButton text={card.en} />

      {flipped ? (
        <div className="card-back">
          <p className="card-ko">{card.ko}</p>
          {card.example && (
            <div className="card-example">
              <p lang="en">{card.example}</p>
              <p className="muted">{card.exampleKo}</p>
              <SpeakButton text={card.example} label="예문 듣기" />
            </div>
          )}
        </div>
      ) : (
        <button type="button" className="btn btn-primary btn-block" onClick={onFlip}>
          뜻 보기
        </button>
      )}
    </article>
  );
}
