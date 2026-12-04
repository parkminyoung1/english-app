import { useCallback, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  TALK_ERROR,
  TALK_ERROR_MESSAGE,
  TALK_ROLE,
  TALK_UNHEARD_MESSAGE,
  findScenario,
  requestTalk,
} from '@/lib/talk';
import type { TalkSaid, TalkScenarioId, TalkTurn } from '@/lib/talk';

/** AI와 주고받는 대화 한 판. 상황이 바뀌면 새로 만든다(key로 다시 마운트). */
export function useTalk(scenarioId: TalkScenarioId, level: number) {
  const [turns, setTurns] = useState<TalkTurn[]>(() => {
    const scenario = findScenario(scenarioId);
    return [{ role: TALK_ROLE.ASSISTANT, text: scenario.opening, ko: scenario.openingKo }];
  });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // 답을 기다리는 동안에도 가장 최근 대화를 읽기 위해 ref에 담아 둔다
  const turnsRef = useRef(turns);
  turnsRef.current = turns;
  const pendingRef = useRef(false);

  /** 내 말(글 또는 녹음)을 보내고 AI가 답한 문장을 돌려준다. 실패하면 null. */
  const send = useCallback(
    async (input: TalkSaid): Promise<string | null> => {
      const typed = 'text' in input ? input.text.trim() : '';
      const audio = 'audio' in input ? input.audio : undefined;
      if ((typed === '' && audio === undefined) || pendingRef.current) return null;
      if (!supabase) {
        setError(TALK_ERROR_MESSAGE[TALK_ERROR.SETUP]);
        return null;
      }

      const history = turnsRef.current;
      // 글로 쓴 말은 바로 보여 주고, 녹음은 AI가 받아 적은 뒤에 보여 준다
      const asked: TalkTurn[] =
        audio === undefined ? [...history, { role: TALK_ROLE.USER, text: typed }] : history;
      setTurns(asked);
      setError(null);
      setPending(true);
      pendingRef.current = true;
      try {
        const result = await requestTalk(supabase, scenarioId, level, asked, audio);
        if (!result.ok) {
          // 보내지 못한 말은 대화에서 빼서, 다시 말하면 같은 자리에서 이어진다
          setTurns(history);
          setError(TALK_ERROR_MESSAGE[result.error]);
          return null;
        }
        const { heard, reply, replyKo, correction, note } = result.reply;
        const said = audio === undefined ? typed : heard;
        if (said === '') {
          setError(TALK_UNHEARD_MESSAGE);
          return null;
        }
        setTurns([
          ...history,
          { role: TALK_ROLE.USER, text: said, correction, note },
          { role: TALK_ROLE.ASSISTANT, text: reply, ko: replyKo },
        ]);
        return reply;
      } finally {
        setPending(false);
        pendingRef.current = false;
      }
    },
    [scenarioId, level],
  );

  return { turns, pending, error, send };
}
