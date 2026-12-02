import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SpeakButton } from '@/components/common/SpeakButton';
import { StudySession } from '@/components/flashcard/StudySession';
import { useAppData } from '@/context/AppDataContext';
import { useLevel } from '@/hooks/useLevel';
import { GRADE, GRADE_LABEL } from '@/lib/sm2';
import { listUnknown } from '@/lib/study';
import { CARD_KIND_LABEL } from '@/types';
import type { Card } from '@/types';

/** 마지막에 '몰라요'로 답한 카드를 모아 보고, 그 카드만 다시 공부한다 */
export function UnknownPage() {
  const { progress } = useAppData();
  const { cards } = useLevel();
  // 공부를 시작한 순간의 목록을 고정해 둔다 (답하는 도중에 목록이 바뀌어 묶음이 끊기지 않게)
  const [studying, setStudying] = useState<Card[] | null>(null);

  const unknown = useMemo(() => listUnknown(cards, progress), [cards, progress]);

  if (studying !== null) {
    return (
      <>
        <div className="page-head">
          <h1>모르는 단어 공부</h1>
          <button type="button" className="btn btn-small" onClick={() => setStudying(null)}>
            목록으로
          </button>
        </div>
        <StudySession cards={studying} />
      </>
    );
  }

  return (
    <>
      <h1>모르는 단어</h1>
      <p className="muted">
        마지막에 ‘{GRADE_LABEL[GRADE.AGAIN]}’로 답한 카드예요. 다시 공부해서 ‘
        {GRADE_LABEL[GRADE.HARD]}’나 ‘{GRADE_LABEL[GRADE.GOOD]}’로 답하면 여기서 빠져요.
      </p>

      {unknown.length === 0 ? (
        <section className="panel center">
          <p className="big-emoji" aria-hidden="true">
            👍
          </p>
          <h2>모르는 카드가 없어요</h2>
          <Link to="/study" className="btn btn-primary btn-block">
            학습하러 가기
          </Link>
        </section>
      ) : (
        <>
          <button
            type="button"
            className="btn btn-primary btn-block unknown-start"
            onClick={() => setStudying(unknown)}
          >
            {unknown.length}장 다시 공부하기
          </button>
          <ul className="unknown-list">
            {unknown.map((card) => (
              <li key={card.id} className="panel">
                <div className="unknown-text">
                  <p className="unknown-en" lang="en">
                    {card.en}
                  </p>
                  <p>{card.ko}</p>
                  <p className="hint">
                    레벨 {card.level} · {CARD_KIND_LABEL[card.kind]}
                  </p>
                </div>
                <SpeakButton text={card.en} label="듣기" />
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
