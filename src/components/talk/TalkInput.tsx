import { useState } from 'react';
import type { FormEvent } from 'react';
import { Icon } from '@/components/common/Icon';
import { MAX_TALK_INPUT } from '@/lib/talk';

interface TalkInputProps {
  /** 음성 인식을 쓸 수 있는 브라우저인지 */
  micSupported: boolean;
  listening: boolean;
  /** 듣는 중에 받아 적고 있는 말 */
  interim: string;
  /** AI의 답을 기다리는 중 */
  busy: boolean;
  onMicToggle: () => void;
  onSend: (text: string) => void;
}

/** 말하기(마이크)와 글로 쓰기. 음성 인식이 안 되는 브라우저에서는 글로 연습한다. */
export function TalkInput({
  micSupported,
  listening,
  interim,
  busy,
  onMicToggle,
  onSend,
}: TalkInputProps) {
  const [typed, setTyped] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (typed.trim() === '') return;
    onSend(typed);
    setTyped('');
  };

  return (
    <div className="talk-input">
      {micSupported ? (
        <button
          type="button"
          className={listening ? 'btn btn-primary talk-mic talk-mic-on' : 'btn btn-primary talk-mic'}
          aria-pressed={listening}
          disabled={busy}
          onClick={onMicToggle}
        >
          <Icon name="mic" size={26} /> {listening ? '다 말했어요' : '눌러서 말하기'}
        </button>
      ) : (
        <p className="hint">
          이 브라우저는 음성 인식을 지원하지 않아요. 아래에 글로 써서 연습할 수 있어요. (크롬에서는
          말로 할 수 있어요.)
        </p>
      )}
      {listening && (
        <p className="talk-interim" lang="en" aria-live="polite">
          {interim === '' ? '…' : interim}
        </p>
      )}

      <form className="talk-form" onSubmit={handleSubmit}>
        <label htmlFor="talk-text">글로 쓰기</label>
        <div className="talk-form-row">
          <input
            id="talk-text"
            type="text"
            lang="en"
            autoComplete="off"
            enterKeyHint="send"
            maxLength={MAX_TALK_INPUT}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
          />
          <button type="submit" className="btn" disabled={busy || typed.trim() === ''}>
            보내기
          </button>
        </div>
      </form>
    </div>
  );
}
