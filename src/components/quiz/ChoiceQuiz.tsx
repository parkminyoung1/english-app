import { useEffect, useState } from 'react';
import { CardTip } from '@/components/common/CardTip';
import { SpeakButton } from '@/components/common/SpeakButton';
import { useSound } from '@/hooks/useSound';
import { useSpeech } from '@/hooks/useSpeech';
import type { ChoiceQuestion } from '@/lib/quiz';
import { SOUND } from '@/lib/sound';

interface ChoiceQuizProps {
  question: ChoiceQuestion;
  /** true면 영어를 글자로 보여주지 않고 소리로만 들려준다 */
  listening: boolean;
  onDone: (correct: boolean) => void;
}

/** 4지선다: 영어를 보고(또는 듣고) 맞는 한국어 뜻을 고른다 */
export function ChoiceQuiz({ question, listening, onDone }: ChoiceQuizProps) {
  const { target, choices } = question;
  const { speak } = useSpeech();
  const play = useSound();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const answered = selectedId !== null;
  const correct = selectedId === target.id;

  useEffect(() => {
    if (listening) speak(target.en);
    // 문제가 처음 나올 때 한 번만 자동 재생한다 (speak는 일부러 의존성에서 뺐다)
  }, [listening, target.en]);

  const handleSelect = (id: string) => {
    setSelectedId(id);
    play(id === target.id ? SOUND.CORRECT : SOUND.WRONG);
  };

  const choiceClass = (id: string) => {
    if (!answered) return 'btn choice';
    if (id === target.id) return 'btn choice choice-correct';
    return id === selectedId ? 'btn choice choice-wrong' : 'btn choice';
  };

  return (
    <div className="panel">
      {listening ? (
        <div className="center">
          <p className="muted">잘 듣고 뜻을 고르세요</p>
          <SpeakButton text={target.en} label="다시 듣기" />
        </div>
      ) : (
        <p className="card-en card-en-word center" lang="en">
          {target.en}
        </p>
      )}

      <div className="choices">
        {choices.map((choice) => (
          <button
            key={choice.id}
            type="button"
            className={choiceClass(choice.id)}
            disabled={answered}
            onClick={() => handleSelect(choice.id)}
          >
            {answered && choice.id === target.id && <span aria-hidden="true">✔ </span>}
            {answered && choice.id === selectedId && !correct && <span aria-hidden="true">✘ </span>}
            {choice.ko}
          </button>
        ))}
      </div>

      {answered && (
        <div className="feedback" role="status">
          <p className={correct ? 'result-correct' : 'result-wrong'}>
            {correct ? '정답이에요!' : '아쉬워요.'}
          </p>
          <p>
            <span lang="en">{target.en}</span> = {target.ko}
          </p>
          {!correct && <CardTip tip={target.tip} />}
          <button type="button" className="btn btn-primary btn-block" onClick={() => onDone(correct)}>
            다음
          </button>
        </div>
      )}
    </div>
  );
}
