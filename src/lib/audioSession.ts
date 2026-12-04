/**
 * 아이폰의 소리 출력 방식을 바꾼다.
 * 아이폰은 마이크(음성 인식·녹음)를 한 번 쓰면 출력을 통화용으로 바꿔 놓아서,
 * 그 뒤로 읽어 주는 목소리가 들리지 않는다. 마이크를 쓸 때와 소리를 낼 때 알맞게 바꿔 준다.
 * 이 기능이 없는 브라우저에서는 아무 일도 하지 않는다.
 */
export const AUDIO_SESSION = {
  /** 브라우저가 알아서 정한다 (음성 인식을 시작할 때) */
  AUTO: 'auto',
  /** 소리를 내기만 한다 (읽어 줄 때) */
  PLAYBACK: 'playback',
  /** 녹음한다 */
  RECORD: 'play-and-record',
} as const;
export type AudioSessionType = (typeof AUDIO_SESSION)[keyof typeof AUDIO_SESSION];

export function setAudioSession(type: AudioSessionType): void {
  if (typeof navigator === 'undefined') return;
  const session: unknown = Reflect.get(navigator, 'audioSession');
  if (typeof session !== 'object' || session === null) return;
  try {
    Reflect.set(session, 'type', type);
  } catch {
    // 지원하지 않는 값이면 그대로 둔다
  }
}
