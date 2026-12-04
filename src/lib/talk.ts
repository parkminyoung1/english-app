import { FunctionsHttpError } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';

/** 서버 기능(supabase/functions/talk)의 상황 id와 같아야 한다. */
export const TALK_SCENARIOS = [
  { id: 'free', label: '자유 대화', opening: "Hi! I'm Emma. How are you today?",
    openingKo: '안녕하세요! 저는 엠마예요. 오늘 기분이 어때요?',
  },
  { id: 'airport', label: '공항 체크인', opening: 'Good morning. May I see your passport, please?',
    openingKo: '좋은 아침입니다. 여권을 보여 주시겠어요?',
  },
  { id: 'hotel', label: '호텔 프런트', opening: 'Welcome to our hotel. Do you have a reservation?',
    openingKo: '저희 호텔에 오신 것을 환영합니다. 예약하셨나요?',
  },
  { id: 'restaurant', label: '식당 주문', opening: 'Hello! Are you ready to order?',
    openingKo: '안녕하세요! 주문하시겠어요?',
  },
  { id: 'directions', label: '길 묻기', opening: 'Hi there. You look lost. Can I help you?',
    openingKo: '안녕하세요. 길을 잃으신 것 같네요. 도와드릴까요?',
  },
  { id: 'shopping', label: '옷 가게', opening: 'Hi! Are you looking for something today?',
    openingKo: '안녕하세요! 오늘 찾으시는 것이 있나요?',
  },
  { id: 'introduction', label: '직장 첫 만남', opening: "Hi, I'm Emma. I just joined the team. What do you do here?",
    openingKo: '안녕하세요, 저는 엠마예요. 이번에 팀에 새로 왔어요. 여기서 어떤 일을 하세요?',
  },
  { id: 'meeting', label: '회의', opening: "Thanks for joining. Let's talk about the schedule. How is your part going?",
    openingKo: '참석해 주셔서 감사합니다. 일정 이야기를 해 봅시다. 맡은 부분은 어떻게 돼 가나요?',
  },
  { id: 'phone', label: '업무 전화', opening: 'Hello, ABC Company. How can I help you?',
    openingKo: '여보세요, ABC 회사입니다. 무엇을 도와드릴까요?',
  },
  { id: 'scheduling', label: '일정 잡기', opening: 'I would like to meet next week. When are you free?',
    openingKo: '다음 주에 만나고 싶은데요. 언제 시간이 되세요?',
  },
] as const;

export type TalkScenarioId = (typeof TALK_SCENARIOS)[number]['id'];

export const TALK_ROLE = { USER: 'user', ASSISTANT: 'assistant' } as const;
export type TalkRole = (typeof TALK_ROLE)[keyof typeof TALK_ROLE];

/** 대화 한 마디. 내 말에는 AI가 고쳐 준 문장과 설명이 붙을 수 있다. */
export interface TalkTurn {
  role: TalkRole;
  text: string;
  /** Emma의 말에 붙는 한국어 뜻 */
  ko?: string;
  correction?: string;
  note?: string;
}

export interface TalkReply {
  /** 녹음으로 말했을 때 서버가 받아 적은 내 말. 글로 말했으면 빈 문자열 */
  heard: string;
  reply: string;
  /** 대답의 한국어 뜻. 서버가 주지 않으면 빈 문자열 */
  replyKo: string;
  /** 고쳐 줄 것이 없으면 빈 문자열 */
  correction: string;
  note: string;
}

/** 서버 기능이 받는 제한과 같다 */
export const MAX_TALK_INPUT = 400;
const MAX_TALK_MESSAGES = 24;

export const TALK_ERROR = {
  AUTH: 'auth',
  FORBIDDEN: 'forbidden',
  LIMIT: 'limit',
  SETUP: 'setup',
  AI: 'ai',
  UNHEARD: 'unheard',
} as const;
export type TalkError = (typeof TALK_ERROR)[keyof typeof TALK_ERROR];

export const TALK_ERROR_MESSAGE: Record<TalkError, string> = {
  auth: '로그인이 필요해요. 설정에서 구글로 로그인해 주세요.',
  forbidden: '이 계정은 AI 회화를 쓸 수 없게 설정돼 있어요.',
  limit: '오늘 무료 사용량을 다 썼어요. 조금 뒤나 내일 다시 해 보세요.',
  setup: 'AI 회화 서버 설정이 아직 끝나지 않았어요.',
  ai: 'AI가 답하지 못했어요. 잠시 뒤 다시 말해 보세요.',
  unheard: '무슨 말인지 잘 못 들었어요. 조금 더 크고 또렷하게 말해 보세요.',
};

/** 내가 한 말: 글로 썼거나, 녹음(WAV, base64)했거나 */
export type TalkSaid = { text: string } | { audio: string };

/** 회화 난이도. 서버 기능의 LEVELS와 같아야 한다. */
export const TALK_LEVELS = [
  { level: 1, label: '레벨 1 · 아주 쉽게' },
  { level: 2, label: '레벨 2 · 쉽게' },
  { level: 3, label: '레벨 3 · 보통' },
  { level: 4, label: '레벨 4 · 어렵게' },
] as const;

/** 학습 레벨에 가장 가까운 회화 난이도 */
export function defaultTalkLevel(unlockedLevel: number): number {
  const levels = TALK_LEVELS.map((item) => item.level);
  return Math.min(Math.max(unlockedLevel, levels[0]), levels[levels.length - 1]);
}

export function findScenario(id: TalkScenarioId) {
  return TALK_SCENARIOS.find((scenario) => scenario.id === id) ?? TALK_SCENARIOS[0];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function isTalkError(value: unknown): value is TalkError {
  return typeof value === 'string' && value in TALK_ERROR_MESSAGE;
}

/** 말소리를 받아 적은 문장은 대소문자·문장부호가 제멋대로라서, 그것만 다른 교정은 교정으로 치지 않는다. */
function sameSentence(a: string, b: string): boolean {
  const normalize = (text: string) => text.toLowerCase().replace(/[^a-z0-9가-힣]+/g, '');
  return normalize(a) === normalize(b);
}

/**
 * AI가 돌려준 글에서 답을 꺼낸다. JSON 앞뒤에 다른 글이 붙어 와도 읽는다.
 * 답할 말(reply)이 없으면 null.
 * said는 내가 한 말(글로 썼거나 서버가 받아 적은 말). 교정이 이 말과 같으면 교정으로 치지 않는다.
 */
export function parseTalkReply(text: string, said = ''): Omit<TalkReply, 'heard'> | null {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
  if (!isRecord(parsed)) return null;

  const reply = readString(parsed.reply);
  if (reply === '') return null;
  const replyKo = readString(parsed.replyKo);
  const correction = readString(parsed.correction);
  if (correction === '' || sameSentence(correction, said)) {
    return { reply, replyKo, correction: '', note: '' };
  }
  return { reply, replyKo, correction, note: readString(parsed.note) };
}

/**
 * 음성 인식이 조각조각 준 말을 한 문장으로 잇는다.
 * 브라우저에 따라 새 조각이 앞의 말을 통째로 다시 담아 오기도 해서, 그런 조각은 덧붙이지 않고 바꿔 끼운다.
 */
export function joinTranscripts(parts: string[]): string {
  let joined = '';
  for (const part of parts) {
    const piece = part.trim();
    if (piece === '') continue;
    if (piece.toLowerCase().startsWith(joined.toLowerCase())) joined = piece;
    else if (!joined.toLowerCase().endsWith(piece.toLowerCase())) joined = `${joined} ${piece}`;
  }
  return joined;
}

/** 서버에 보낼 대화. 너무 길어지면 최근 것만 보낸다. */
export function toTalkMessages(turns: TalkTurn[]): { role: TalkRole; text: string }[] {
  return turns
    .slice(-MAX_TALK_MESSAGES)
    .map((turn) => ({ role: turn.role, text: turn.text.slice(0, MAX_TALK_INPUT) }));
}

export type TalkResult = { ok: true; reply: TalkReply } | { ok: false; error: TalkError };

/**
 * 서버 기능을 불러 AI의 답을 받는다.
 * 글로 말했으면 turns의 마지막이 내 말이고, 녹음으로 말했으면 turns는 그 앞까지이고 audio에 녹음을 준다.
 */
export async function requestTalk(
  client: SupabaseClient,
  scenario: TalkScenarioId,
  level: number,
  turns: TalkTurn[],
  audio?: string,
): Promise<TalkResult> {
  const { data, error } = await client.functions.invoke('talk', {
    body: { scenario, level, messages: toTalkMessages(turns), audio },
  });

  if (error) {
    if (error instanceof FunctionsHttpError) {
      const body: unknown = await error.context.json().catch(() => null);
      if (isRecord(body) && isTalkError(body.error)) return { ok: false, error: body.error };
      // 서버 기능이 아직 배포되지 않았을 때
      if (error.context.status === 404) return { ok: false, error: TALK_ERROR.SETUP };
    }
    return { ok: false, error: TALK_ERROR.AI };
  }

  if (!isRecord(data)) return { ok: false, error: TALK_ERROR.AI };
  const heard = audio === undefined ? '' : readString(data.heard);
  if (audio !== undefined && heard === '') return { ok: false, error: TALK_ERROR.UNHEARD };
  const said = audio === undefined ? (turns[turns.length - 1]?.text ?? '') : heard;
  const reply = parseTalkReply(readString(data.text), said);
  return reply ? { ok: true, reply: { ...reply, heard } } : { ok: false, error: TALK_ERROR.AI };
}
