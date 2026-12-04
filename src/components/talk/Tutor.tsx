export const TUTOR_MOOD = {
  IDLE: 'idle',
  SPEAKING: 'speaking',
  LISTENING: 'listening',
  THINKING: 'thinking',
} as const;
export type TutorMood = (typeof TUTOR_MOOD)[keyof typeof TUTOR_MOOD];

const MOOD_LABEL: Record<TutorMood, string> = {
  idle: '마이크를 눌러 말해 보세요',
  speaking: 'Emma가 말하고 있어요',
  listening: '듣고 있어요… 영어로 말해 보세요',
  thinking: '생각하고 있어요…',
};

interface TutorProps {
  mood: TutorMood;
}

/** 대화 상대 Emma. 말할 때 입이 움직이고, 들을 때는 귀 옆에 소리 물결이 나온다. */
export function Tutor({ mood }: TutorProps) {
  return (
    <figure className={`tutor tutor-${mood}`}>
      <svg viewBox="0 0 120 120" width="132" height="132" aria-hidden="true" focusable="false">
        <circle className="tutor-backdrop" cx="60" cy="60" r="58" />
        {/* 뒷머리 */}
        <path className="tutor-hair" d="M27 58c0-23 14-37 33-37s33 14 33 37v24H27z" />
        {/* 어깨와 옷 */}
        <path className="tutor-top" d="M22 118c2-19 17-29 38-29s36 10 38 29z" />
        <path className="tutor-skin" d="M52 82h16v12a8 8 0 0 1-16 0z" />
        {/* 얼굴 */}
        <ellipse className="tutor-skin" cx="60" cy="62" rx="24" ry="27" />
        {/* 앞머리 */}
        <path className="tutor-hair" d="M35 60c-1-20 10-32 26-32 15 0 25 11 24 31-9-3-16-9-21-18-6 10-16 16-29 19z" />
        <g className="tutor-eyes">
          <ellipse cx="50" cy="63" rx="2.6" ry="3.4" />
          <ellipse cx="70" cy="63" rx="2.6" ry="3.4" />
        </g>
        <circle className="tutor-cheek" cx="43" cy="72" r="4" />
        <circle className="tutor-cheek" cx="77" cy="72" r="4" />
        <path className="tutor-smile" d="M52 75c4 5 12 5 16 0" />
        <ellipse className="tutor-mouth" cx="60" cy="77" rx="5.5" ry="4.5" />
        <g className="tutor-waves">
          <path d="M96 52c4 5 4 13 0 18" />
          <path d="M103 46c7 9 7 21 0 30" />
        </g>
      </svg>
      <figcaption className="tutor-status" role="status">
        {MOOD_LABEL[mood]}
      </figcaption>
    </figure>
  );
}
