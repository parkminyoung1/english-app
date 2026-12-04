import { useState } from 'react';
import { SelectField } from '@/components/common/SelectField';
import { TalkSession } from '@/components/talk/TalkSession';
import { useSync } from '@/context/SyncContext';
import { useLevel } from '@/hooks/useLevel';
import { TALK_SCENARIOS } from '@/lib/talk';
import type { TalkScenarioId } from '@/lib/talk';

const SCENARIO_OPTIONS = TALK_SCENARIOS.map((scenario) => ({
  value: scenario.id,
  label: scenario.label,
}));

export function TalkPage() {
  const { configured, authReady, email, signIn } = useSync();
  const { unlockedLevel } = useLevel();
  const [scenarioId, setScenarioId] = useState<TalkScenarioId>('free');
  const [started, setStarted] = useState(false);

  if (!configured) {
    return (
      <>
        <h1>AI 회화</h1>
        <p className="muted">이 앱에는 AI 회화가 연결돼 있지 않아요.</p>
      </>
    );
  }
  if (!authReady) return <p className="muted center">불러오는 중…</p>;
  if (email === null) {
    return (
      <>
        <h1>AI 회화</h1>
        <p className="muted">AI 회화는 로그인한 뒤에 쓸 수 있어요.</p>
        <button type="button" className="btn btn-primary btn-block" onClick={() => void signIn()}>
          구글로 로그인
        </button>
      </>
    );
  }

  if (!started) {
    return (
      <>
        <h1>AI 회화</h1>
        <p className="muted">
          Emma와 영어로 이야기해요. 내가 한 말이 어색하면 더 자연스러운 문장으로 고쳐 줘요. 지금
          레벨(레벨 {unlockedLevel})에 맞춰 쉽게 말해요.
        </p>
        <SelectField
          id="talk-scenario"
          label="상황"
          options={SCENARIO_OPTIONS}
          value={scenarioId}
          onChange={setScenarioId}
        />
        <p className="hint">
          내가 한 말은 답을 만들기 위해 Google의 AI로 보내져요. 이름이나 연락처 같은 개인 정보는
          말하지 마세요.
        </p>
        <button type="button" className="btn btn-primary btn-block" onClick={() => setStarted(true)}>
          대화 시작
        </button>
      </>
    );
  }

  return (
    <>
      <div className="page-head">
        <h1>AI 회화</h1>
        <button type="button" className="btn btn-small" onClick={() => setStarted(false)}>
          그만하기
        </button>
      </div>
      <TalkSession key={scenarioId} scenarioId={scenarioId} level={unlockedLevel} />
    </>
  );
}
