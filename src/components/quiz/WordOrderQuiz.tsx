import { useState } from 'react';
import { CardTip } from '@/components/common/CardTip';
import { SpeakButton } from '@/components/common/SpeakButton';
import { useSound } from '@/hooks/useSound';
import { isOrderCorrect } from '@/lib/quiz';
import type { OrderQuestion } from '@/lib/quiz';
import { SOUND } from '@/lib/sound';

interface WordOrderQuizProps {
  question: OrderQuestion;
  onDone: (correct: boolean) => void;
}

/** 한국어 문장을 보고 영어 단어 조각을 순서대로 눌러 문장을 만든다 */
export function WordOrderQuiz({ question, onDone }: WordOrderQuizProps) {
  const { target, tokens, answer } = question;
  // 같은 단어가 두 번 나올 수 있어 조각의 위치(번호)로 고른 순서를 기억한다
  const [picked, setPicked] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const play = useSound();

  const pickedWords = picked.map((tokenIndex) => tokens[tokenIndex]);
  const correct = isOrderCorrect(pickedWords, answer);
  const remaining = tokens.map((_, tokenIndex) => tokenIndex).filter((i) => !picked.includes(i));

  const handleCheck = () => {
    setChecked(true);
    play(correct ? SOUND.CORRECT : SOUND.WRONG);
  };

  return (
    <div className="panel">
      <p className="muted center">단어를 순서대로 눌러 문장을 만드세요</p>
      <p className="card-ko center">{target.ko}</p>

      <div className="order-answer" aria-label="내가 만든 문장" lang="en">
        {picked.map((tokenIndex) => (
          <button
            key={tokenIndex}
            type="button"
            className="btn token"
            disabled={checked}
            onClick={() => setPicked(picked.filter((i) => i !== tokenIndex))}
          >
            {tokens[tokenIndex]}
          </button>
        ))}
      </div>

      <div className="order-pool" aria-label="고를 수 있는 단어" lang="en">
        {remaining.map((tokenIndex) => (
          <button
            key={tokenIndex}
            type="button"
            className="btn token"
            disabled={checked}
            onClick={() => setPicked([...picked, tokenIndex])}
          >
            {tokens[tokenIndex]}
          </button>
        ))}
      </div>

      {checked ? (
        <div className="feedback" role="status">
          <p className={correct ? 'result-correct' : 'result-wrong'}>
            {correct ? '정답이에요!' : '아쉬워요. 정답은 아래와 같아요.'}
          </p>
          <p lang="en">{target.en}</p>
          <SpeakButton text={target.en} />
          {!correct && <CardTip tip={target.tip} />}
          <button type="button" className="btn btn-primary btn-block" onClick={() => onDone(correct)}>
            다음
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="btn btn-primary btn-block"
          disabled={remaining.length > 0}
          onClick={handleCheck}
        >
          확인
        </button>
      )}
    </div>
  );
}
