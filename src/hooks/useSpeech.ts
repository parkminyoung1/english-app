import { useCallback, useEffect, useState } from 'react';
import { useAppData } from '@/context/AppDataContext';

const SPEECH_LANG = 'en-US';
/** 끝났다는 신호를 주지 않는 브라우저가 있어, 이 시간이 지나면 말이 끝난 것으로 본다 */
const SPEAKING_TIMEOUT_MS = 15000;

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
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    },
    [settings.speechRate, voices],
  );

  const cancel = useCallback(() => {
    if (supported) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  return { speak, cancel, supported, speaking };
}
