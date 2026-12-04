import { useEffect, useState } from 'react';
import { Icon } from '@/components/common/Icon';
import { useSpeech } from '@/hooks/useSpeech';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useTalk } from '@/hooks/useTalk';
import { TALK_ROLE } from '@/lib/talk';
import type { TalkScenarioId } from '@/lib/talk';
import { TalkInput } from './TalkInput';
import { TalkLog } from './TalkLog';
import { TUTOR_MOOD, Tutor } from './Tutor';
import type { TutorMood } from './Tutor';

interface TalkSessionProps {
  scenarioId: TalkScenarioId;
  level: number;
}

/** 대화 한 판: Emma가 먼저 말을 걸고, 내가 말하면 고쳐 주고 대답한다. */
export function TalkSession({ scenarioId, level }: TalkSessionProps) {
  const { turns, pending, error, send } = useTalk(scenarioId, level);
  const { speak, cancel, speaking } = useSpeech();

  const handleSend = async (text: string) => {
    const reply = await send(text);
    if (reply !== null) speak(reply);
  };
  const recognition = useSpeechRecognition((text) => void handleSend(text));

  const lastTurn = turns.findLast((turn) => turn.role === TALK_ROLE.ASSISTANT);
  const lastSaid = lastTurn?.text ?? '';
  const meaning = lastTurn?.ko ?? '';
  /** 뜻을 펼쳐 본 Emma의 말. 새 말이 나오면 다시 접힌다. */
  const [shownMeaningOf, setShownMeaningOf] = useState<string | null>(null);
  const meaningShown = shownMeaningOf === lastSaid;

  // 대화를 시작하면 Emma의 첫 마디를 들려준다 (시작 버튼을 누른 직후라 소리가 막히지 않는다)
  useEffect(() => {
    speak(lastSaid);
    // 처음 한 번만 읽는다. 그다음 답은 handleSend가 읽는다.
  }, []);

  const handleMicToggle = () => {
    if (recognition.listening) {
      recognition.finish();
      return;
    }
    // Emma의 목소리를 마이크가 다시 받아 적지 않도록 먼저 멈춘다
    cancel();
    recognition.start();
  };

  let mood: TutorMood = TUTOR_MOOD.IDLE;
  if (recognition.listening) mood = TUTOR_MOOD.LISTENING;
  else if (pending) mood = TUTOR_MOOD.THINKING;
  else if (speaking) mood = TUTOR_MOOD.SPEAKING;

  return (
    <>
      <section className="talk-stage" aria-label="Emma">
        <Tutor mood={mood} />
        <div className="talk-bubble">
          <p lang="en">{lastSaid}</p>
          {meaningShown && <p className="talk-meaning">{meaning}</p>}
          <div className="talk-bubble-actions">
            <button type="button" className="btn btn-speak" onClick={() => speak(lastSaid)}>
              <Icon name="speaker" /> 다시 듣기
            </button>
            {meaning !== '' && (
              <button
                type="button"
                className="btn btn-speak"
                aria-expanded={meaningShown}
                onClick={() => setShownMeaningOf(meaningShown ? null : lastSaid)}
              >
                {meaningShown ? '뜻 숨기기' : '뜻 보기'}
              </button>
            )}
          </div>
        </div>
      </section>

      {(error ?? recognition.error) && (
        <p className="banner" role="alert">
          ⚠ {error ?? recognition.error}
        </p>
      )}

      <TalkInput
        micSupported={recognition.supported}
        listening={recognition.listening}
        interim={recognition.interim}
        busy={pending}
        onMicToggle={handleMicToggle}
        onSend={(text) => void handleSend(text)}
      />

      <TalkLog turns={turns} />
    </>
  );
}
