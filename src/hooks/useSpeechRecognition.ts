import { useCallback, useEffect, useRef, useState } from 'react';
import { AUDIO_SESSION, setAudioSession } from '@/lib/audioSession';
import { joinTranscripts } from '@/lib/talk';

const RECOGNITION_LANG = 'en-US';
/** 말을 하다가 이만큼 조용하면 다 말한 것으로 본다. 생각하며 천천히 말해도 끊기지 않을 만큼 둔다. */
const SILENCE_AFTER_SPEECH_MS = 2500;
/** 아무 말도 들리지 않을 때 기다리는 시간 */
const SILENCE_BEFORE_SPEECH_MS = 10000;

// 브라우저의 음성 인식(Web Speech API)에서 쓰는 부분만 적은 타입
interface RecognitionResult {
  isFinal: boolean;
  0: { transcript: string };
}
interface RecognitionEvent {
  results: ArrayLike<RecognitionResult>;
}
interface RecognitionErrorEvent {
  error: string;
}
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type RecognitionConstructor = new () => Recognition;

function findRecognition(): RecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const candidate: unknown =
    Reflect.get(window, 'SpeechRecognition') ?? Reflect.get(window, 'webkitSpeechRecognition');
  // 표준 타입 정의에 없는 API라서 여기 한 곳에서만 타입을 단언한다
  return typeof candidate === 'function' ? (candidate as RecognitionConstructor) : null;
}

const RecognitionClass = findRecognition();

const ERROR_MESSAGE: Record<string, string> = {
  'not-allowed': '마이크 사용이 막혀 있어요. 브라우저에서 마이크를 허용해 주세요.',
  'service-not-allowed': '마이크 사용이 막혀 있어요. 브라우저에서 마이크를 허용해 주세요.',
  'no-speech': '소리가 들리지 않았어요. 다시 눌러서 말해 보세요.',
  'audio-capture': '마이크를 찾지 못했어요.',
  network: '음성 인식에 인터넷 연결이 필요해요.',
};

/**
 * 영어(en-US) 말소리를 글로 받아 적는다.
 * 말이 끝나면 onFinal에 받아 적은 문장을 넘긴다.
 */
export function useSpeechRecognition(onFinal: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<Recognition | null>(null);
  const onFinalRef = useRef(onFinal);
  onFinalRef.current = onFinal;

  /** 듣던 것을 버리고 끈다 (화면을 떠날 때). */
  const stop = useCallback(() => {
    const recognition = recognitionRef.current;
    if (recognition) {
      recognition.onend = null;
      recognition.abort();
    }
    recognitionRef.current = null;
    setListening(false);
    setInterim('');
  }, []);

  /** 말을 다 했을 때: 지금까지 들은 말을 마무리해서 넘긴다. */
  const finish = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  const start = useCallback(() => {
    if (!RecognitionClass || recognitionRef.current) return;
    const recognition = new RecognitionClass();
    recognition.lang = RECOGNITION_LANG;
    recognition.interimResults = true;
    // 말하다 잠깐 멈춰도 끊지 않고 계속 듣는다. 끝은 버튼이나 아래 타이머가 정한다.
    recognition.continuous = true;
    let heard = '';
    let failed = false;
    let timer = 0;
    const waitForSilence = (ms: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => recognition.stop(), ms);
    };

    recognition.onresult = (event) => {
      // 확정 전의 말도 모아 둔다. 버튼을 눌러 끝내면 확정 없이 끝나는 브라우저가 있다.
      heard = joinTranscripts(Array.from(event.results).map((result) => result[0].transcript));
      setInterim(heard);
      waitForSilence(SILENCE_AFTER_SPEECH_MS);
    };
    recognition.onerror = (event) => {
      failed = true;
      setError(ERROR_MESSAGE[event.error] ?? '음성을 알아듣지 못했어요. 다시 해 보세요.');
    };
    recognition.onend = () => {
      window.clearTimeout(timer);
      setAudioSession(AUDIO_SESSION.PLAYBACK);
      recognitionRef.current = null;
      setListening(false);
      setInterim('');
      if (heard !== '') onFinalRef.current(heard);
      else if (!failed) setError(ERROR_MESSAGE['no-speech']);
    };

    recognitionRef.current = recognition;
    setError(null);
    setListening(true);
    try {
      // 읽어 주느라 재생용으로 바꿔 둔 출력을 풀어야 마이크를 쓸 수 있다
      setAudioSession(AUDIO_SESSION.AUTO);
      recognition.start();
      waitForSilence(SILENCE_BEFORE_SPEECH_MS);
    } catch {
      recognitionRef.current = null;
      setListening(false);
      setError('음성 인식을 시작하지 못했어요. 다시 눌러 보세요.');
    }
  }, []);

  // 화면을 떠나면 마이크를 끈다
  useEffect(() => stop, [stop]);

  return { supported: RecognitionClass !== null, listening, interim, error, start, finish };
}
