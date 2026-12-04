import { useCallback, useEffect, useRef, useState } from 'react';
import { MAX_RECORD_SECONDS, toWavBase64 } from '@/lib/wav';

const MS_PER_SECOND = 1000;

const RECORDER_ERROR = {
  blocked: '마이크 사용이 막혀 있어요. 브라우저에서 마이크를 허용해 주세요.',
  missing: '마이크를 찾지 못했어요.',
  silent: '소리가 들리지 않았어요. 다시 눌러서 말해 보세요.',
  failed: '녹음하지 못했어요. 다시 눌러 보세요.',
} as const;

function canRecord(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices?.getUserMedia === 'function' &&
    typeof MediaRecorder !== 'undefined' &&
    typeof AudioContext !== 'undefined'
  );
}

const SUPPORTED = canRecord();

const AUDIO_SESSION = { RECORD: 'play-and-record', PLAYBACK: 'playback' } as const;
type AudioSessionType = (typeof AUDIO_SESSION)[keyof typeof AUDIO_SESSION];

/**
 * 아이폰은 마이크를 한 번 쓰면 소리 출력을 통화용(작은 소리)으로 바꿔 놓아서,
 * 녹음이 끝난 뒤 읽어 주는 목소리가 들리지 않는다. 쓸 때만 녹음용으로 바꾸고 끝나면 되돌린다.
 * 이 기능이 없는 브라우저에서는 아무 일도 하지 않는다.
 */
function setAudioSession(type: AudioSessionType): void {
  const session: unknown = Reflect.get(navigator, 'audioSession');
  if (typeof session !== 'object' || session === null) return;
  try {
    Reflect.set(session, 'type', type);
  } catch {
    // 지원하지 않는 값이면 그대로 둔다
  }
}

function startErrorMessage(cause: unknown): string {
  const name = cause instanceof DOMException ? cause.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return RECORDER_ERROR.blocked;
  if (name === 'NotFoundError') return RECORDER_ERROR.missing;
  return RECORDER_ERROR.failed;
}

/** 녹음한 소리를 풀어서 보낼 수 있는 WAV(base64)로 바꾼다. 아무 소리도 없으면 null. */
async function convert(blob: Blob): Promise<string | null> {
  if (blob.size === 0) return null;
  const context = new AudioContext();
  try {
    const decoded = await context.decodeAudioData(await blob.arrayBuffer());
    const channels = Array.from({ length: decoded.numberOfChannels }, (_, index) =>
      decoded.getChannelData(index),
    );
    return toWavBase64(channels, decoded.sampleRate);
  } finally {
    void context.close();
  }
}

interface Session {
  recorder: MediaRecorder;
  stream: MediaStream;
  timer: number;
  /** 버리고 끝낼 때 true */
  discarded: boolean;
}

/**
 * 마이크로 말소리를 녹음한다. 브라우저의 음성 인식을 쓰지 않아서 아이폰에서도 된다.
 * 다 말하면 onFinal에 녹음(WAV, base64)을 넘긴다.
 */
export function useRecorder(onFinal: (wavBase64: string) => void) {
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const startingRef = useRef(false);
  const onFinalRef = useRef(onFinal);
  onFinalRef.current = onFinal;

  const close = useCallback((session: Session) => {
    window.clearTimeout(session.timer);
    // 마이크를 놓아야 아이폰에서 Emma의 목소리가 다시 크게 나온다
    session.stream.getTracks().forEach((track) => track.stop());
    setAudioSession(AUDIO_SESSION.PLAYBACK);
    if (sessionRef.current === session) sessionRef.current = null;
    setRecording(false);
  }, []);

  /** 다 말했을 때: 녹음을 끝내고 넘긴다. */
  const finish = useCallback(() => {
    const session = sessionRef.current;
    if (session && session.recorder.state !== 'inactive') session.recorder.stop();
  }, []);

  /** 녹음을 버리고 끈다 (화면을 떠날 때). */
  const cancel = useCallback(() => {
    const session = sessionRef.current;
    if (!session) return;
    session.discarded = true;
    if (session.recorder.state !== 'inactive') session.recorder.stop();
    close(session);
  }, [close]);

  const start = useCallback(async () => {
    if (!SUPPORTED || sessionRef.current || startingRef.current) return;
    startingRef.current = true;
    setError(null);
    try {
      setAudioSession(AUDIO_SESSION.RECORD);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      const session: Session = {
        recorder,
        stream,
        discarded: false,
        timer: window.setTimeout(finish, MAX_RECORD_SECONDS * MS_PER_SECOND),
      };

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onstop = () => {
        close(session);
        if (session.discarded) return;
        convert(new Blob(chunks, { type: recorder.mimeType }))
          .then((wav) => {
            if (wav === null) setError(RECORDER_ERROR.silent);
            else onFinalRef.current(wav);
          })
          .catch(() => setError(RECORDER_ERROR.failed));
      };

      sessionRef.current = session;
      recorder.start();
      setRecording(true);
    } catch (cause) {
      setAudioSession(AUDIO_SESSION.PLAYBACK);
      setError(startErrorMessage(cause));
    } finally {
      startingRef.current = false;
    }
  }, [close, finish]);

  // 화면을 떠나면 마이크를 끈다
  useEffect(() => cancel, [cancel]);

  return { supported: SUPPORTED, recording, error, start, finish };
}
