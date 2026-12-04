import { useCallback, useEffect, useRef, useState } from 'react';

const RECOGNITION_LANG = 'en-US';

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

  const stop = useCallback(() => {
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    setListening(false);
    setInterim('');
  }, []);

  const start = useCallback(() => {
    if (!RecognitionClass || recognitionRef.current) return;
    const recognition = new RecognitionClass();
    recognition.lang = RECOGNITION_LANG;
    recognition.interimResults = true;
    recognition.continuous = false;
    let finalText = '';

    recognition.onresult = (event) => {
      const results = Array.from(event.results);
      finalText = results
        .filter((result) => result.isFinal)
        .map((result) => result[0].transcript)
        .join(' ')
        .trim();
      setInterim(results.map((result) => result[0].transcript).join(' '));
    };
    recognition.onerror = (event) => {
      // 직접 멈춘 경우(aborted)는 오류로 보여 주지 않는다
      if (event.error !== 'aborted') {
        setError(ERROR_MESSAGE[event.error] ?? '음성을 알아듣지 못했어요. 다시 해 보세요.');
      }
    };
    recognition.onend = () => {
      recognitionRef.current = null;
      setListening(false);
      setInterim('');
      if (finalText !== '') onFinalRef.current(finalText);
    };

    recognitionRef.current = recognition;
    setError(null);
    setListening(true);
    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setListening(false);
      setError('음성 인식을 시작하지 못했어요. 다시 눌러 보세요.');
    }
  }, []);

  // 화면을 떠나면 마이크를 끈다
  useEffect(() => stop, [stop]);

  return { supported: RecognitionClass !== null, listening, interim, error, start, stop };
}
