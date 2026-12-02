export const SOUND = {
  CORRECT: 'correct',
  WRONG: 'wrong',
  COMPLETE: 'complete',
} as const;

export type Sound = (typeof SOUND)[keyof typeof SOUND];

interface Note {
  /** 주파수(Hz) */
  frequency: number;
  /** 시작 시각(초) */
  at: number;
  /** 길이(초) */
  length: number;
}

/** 소리 파일 없이 짧은 음을 직접 만들어 낸다 */
const NOTES: Record<Sound, Note[]> = {
  correct: [
    { frequency: 660, at: 0, length: 0.1 },
    { frequency: 880, at: 0.1, length: 0.16 },
  ],
  wrong: [{ frequency: 196, at: 0, length: 0.25 }],
  complete: [
    { frequency: 523, at: 0, length: 0.12 },
    { frequency: 659, at: 0.12, length: 0.12 },
    { frequency: 784, at: 0.24, length: 0.12 },
    { frequency: 1047, at: 0.36, length: 0.3 },
  ],
};

const VOLUME = 0.12;

let context: AudioContext | undefined;

/** 효과음 재생. 소리를 낼 수 없는 환경이면 아무 일도 하지 않는다. */
export function playSound(sound: Sound): void {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return;
  try {
    context ??= new AudioContext();
    // 브라우저는 사용자가 누르기 전까지 소리를 멈춰 둔다
    if (context.state === 'suspended') void context.resume();

    const start = context.currentTime;
    for (const note of NOTES[sound]) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = note.frequency;
      // 끝을 부드럽게 줄여서 '딱' 소리를 없앤다
      gain.gain.setValueAtTime(VOLUME, start + note.at);
      gain.gain.exponentialRampToValueAtTime(0.001, start + note.at + note.length);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(start + note.at);
      oscillator.stop(start + note.at + note.length);
    }
  } catch {
    // 효과음은 없어도 학습에 지장이 없으므로 조용히 넘어간다
  }
}
