import { TALK_ROLE } from '@/lib/talk';
import type { TalkTurn } from '@/lib/talk';

interface TalkLogProps {
  turns: TalkTurn[];
}

/** 지금까지 주고받은 대화를 최신순으로 보여 준다. 내 말에는 고쳐 준 문장이 함께 나온다. */
export function TalkLog({ turns }: TalkLogProps) {
  // 대화는 뒤에만 덧붙으므로 원래 순서 번호가 곧 고유한 키다
  const newestFirst = turns.map((turn, index) => ({ turn, index })).reverse();

  return (
    <ol className="talk-log" reversed aria-label="지금까지 대화 (최신순)">
      {newestFirst.map(({ turn, index }) => (
        <li key={index} className={turn.role === TALK_ROLE.USER ? 'talk-turn talk-mine' : 'talk-turn'}>
          <p className="talk-who">{turn.role === TALK_ROLE.USER ? '나' : 'Emma'}</p>
          <p lang="en">{turn.text}</p>
          {turn.correction && (
            <div className="talk-fix">
              <p className="talk-fix-title">이렇게 말하면 더 좋아요</p>
              <p lang="en">
                <span className="marker">{turn.correction}</span>
              </p>
              {turn.note && <p className="muted">{turn.note}</p>}
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}
