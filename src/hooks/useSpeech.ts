import { useCallback, useEffect, useState } from 'react';
import { useAppData } from '@/context/AppDataContext';
import { AUDIO_SESSION, setAudioSession } from '@/lib/audioSession';

const SPEECH_LANG = 'en-US';
/** 끝났다는 신호를 주지 않는 브라우저가 있어, 이 시간이 지나면 말이 끝난 것으로 본다 */
const SPEAKING_TIMEOUT_MS = 15000;
/** 소리를 미리 열어 둘 때 쓰는 아주 짧은 말 (빈 문자열은 무시하는 브라우저가 있다) */
const UNLOCK_TEXT = 'a';

const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

function pickVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  return (
    voices.find((voice) => voice.lang === SPEECH_LANG) ??
    voices.find((voice) => voice.lang.startsWith('en'))
  );
}

/** 영어(en-US) 발음 재생. 속도는 설정 값을 따른다. */
export function useSpeech() {
  const { settings } = useAppData();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() =>
    supported ? window.speechSynthesis.getVoices() : [],
  );
  /** 지금 소리를 내고 있는지 (말하는 캐릭터의 입을 움직일 때 쓴다) */
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    if (!speaking) return undefined;
    const timer = window.setTimeout(() => setSpeaking(false), SPEAKING_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [speaking]);

  useEffect(() => {
    if (!supported) return undefined;
    // 음성 목록은 브라우저가 늦게 채워 주는 경우가 많다
    const handleVoicesChanged = () => setVoices(window.speechSynthesis.getVoices());
    window.speechSynthesis.addEventListener('voiceschanged', handleVoicesChanged);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', handleVoicesChanged);
      window.speechSynthesis.cancel();
    };
  }, []);

  const speak = useCallback(
    (text: string, rate: number = settings.speechRate) => {
      if (!supported) return;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = SPEECH_LANG;
      utterance.rate = rate;
      const voice = pickVoice(voices);
      if (voice) utterance.voice = voice;
      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      // AI 회화에서 마이크를 쓴 뒤에도 소리가 나도록 출력을 재생용으로 되돌린다
      setAudioSession(AUDIO_SESSION.PLAYBACK);
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    },
    [settings.speechRate, voices],
  );

  const cancel = useCallback(() => {
    if (supported) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  /**
   * 버튼을 누른 순간에 불러 둔다. 아이폰은 누른 순간에 한 번 소리를 낸 적이 있어야
   * 나중에(AI의 답이 온 뒤) 내는 소리를 막지 않는다. 소리 크기 0이라 들리지 않는다.
   */
  const unlock = useCallback(() => {
    if (!supported) return;
    const utterance = new SpeechSynthesisUtterance(UNLOCK_TEXT);
    utterance.lang = SPEECH_LANG;
    utterance.volume = 0;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }, []);

  return { speak, cancel, unlock, supported, speaking };
}
