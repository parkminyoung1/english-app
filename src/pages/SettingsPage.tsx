import { Icon } from '@/components/common/Icon';
import { useState } from 'react';
import type { ChangeEvent } from 'react';
import { AccountPanel } from '@/components/settings/AccountPanel';
import { useAppData } from '@/context/AppDataContext';
import { useSpeech } from '@/hooks/useSpeech';
import { GOAL_RANGE, RATE_RANGE, downloadBackup, parseBackup, serializeBackup } from '@/lib/backup';
import { toDateString } from '@/lib/date';

const SAMPLE_SENTENCE = 'Nice to meet you.';

interface Notice {
  ok: boolean;
  text: string;
}

export function SettingsPage() {
  const { settings, updateSettings, exportSnapshot, importSnapshot } = useAppData();
  const { speak, supported } = useSpeech();
  const [notice, setNotice] = useState<Notice | null>(null);

  const handleGoalChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = Math.round(Number(event.target.value));
    if (!Number.isFinite(value)) return;
    void updateSettings({ dailyGoal: Math.min(GOAL_RANGE.max, Math.max(GOAL_RANGE.min, value)) });
  };

  const handleRateChange = (event: ChangeEvent<HTMLInputElement>) => {
    // 0.1 단위 실수 오차(0.7999…)를 없앤다
    void updateSettings({ speechRate: Math.round(Number(event.target.value) * 10) / 10 });
  };

  const handleExport = () => {
    downloadBackup(serializeBackup(exportSnapshot()), `english-app-backup-${toDateString()}.json`);
    setNotice({ ok: true, text: '백업 파일을 내려받았어요.' });
  };

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const snapshot = parseBackup(await file.text());
      const message = `지금 진도를 지우고 백업(카드 ${snapshot.progress.length}장)으로 바꿀까요?`;
      if (window.confirm(message)) {
        await importSnapshot(snapshot);
        setNotice({ ok: true, text: '백업을 가져왔어요.' });
      }
    } catch (error) {
      const reason = error instanceof Error ? error.message : '알 수 없는 오류';
      setNotice({ ok: false, text: `가져오지 못했어요: ${reason}` });
    } finally {
      // 같은 파일을 다시 고를 수 있게 비운다
      input.value = '';
    }
  };

  return (
    <>
      <h1>설정</h1>

      <AccountPanel />

      <section className="panel" aria-labelledby="goal-setting">
        <h2 id="goal-setting">오늘 목표</h2>
        <label htmlFor="daily-goal">하루에 학습할 카드 수</label>
        <input
          id="daily-goal"
          type="number"
          inputMode="numeric"
          min={GOAL_RANGE.min}
          max={GOAL_RANGE.max}
          value={settings.dailyGoal}
          onChange={handleGoalChange}
        />
      </section>

      <section className="panel" aria-labelledby="level-setting">
        <h2 id="level-setting">레벨</h2>
        <p className="muted">
          승급 시험은 홈 화면에서 언제든 볼 수 있어요. 20문제 중 16문제 이상 맞히면 다음 레벨이
          열리고, 한 번 열린 레벨은 다시 닫히지 않아요. 레벨은 4까지 있어요.
        </p>
        <label htmlFor="unlock-all" className="check-label">
          <input
            id="unlock-all"
            type="checkbox"
            checked={settings.unlockAllLevels}
            onChange={(event) => void updateSettings({ unlockAllLevels: event.target.checked })}
          />
          시험 없이 모든 레벨 열기
        </label>
      </section>

      <section className="panel" aria-labelledby="speech-setting">
        <h2 id="speech-setting">발음</h2>
        <label htmlFor="speech-rate">말하기 속도: {settings.speechRate.toFixed(1)}배</label>
        <input
          id="speech-rate"
          type="range"
          min={RATE_RANGE.min}
          max={RATE_RANGE.max}
          step={RATE_RANGE.step}
          value={settings.speechRate}
          onChange={handleRateChange}
        />
        {supported ? (
          <button type="button" className="btn btn-block" onClick={() => speak(SAMPLE_SENTENCE)}>
            <Icon name="speaker" /> 들어 보기
          </button>
        ) : (
          <p className="hint">이 브라우저는 발음 듣기를 지원하지 않습니다.</p>
        )}
      </section>

      <section className="panel" aria-labelledby="sound-setting">
        <h2 id="sound-setting">효과음</h2>
        <label htmlFor="sound-enabled" className="check-label">
          <input
            id="sound-enabled"
            type="checkbox"
            checked={settings.soundEnabled}
            onChange={(event) => void updateSettings({ soundEnabled: event.target.checked })}
          />
          정답·오답·완료 소리 켜기
        </label>
      </section>

      <section className="panel" aria-labelledby="backup-setting">
        <h2 id="backup-setting">백업</h2>
        <p className="muted">진도는 이 기기의 브라우저에만 저장돼요. 가끔 파일로 내려받아 두세요.</p>
        <button type="button" className="btn btn-block" onClick={handleExport}>
          JSON으로 내보내기
        </button>
        <label htmlFor="backup-file">백업 파일 가져오기</label>
        <input id="backup-file" type="file" accept="application/json,.json" onChange={handleImport} />
        {notice && (
          <p className={notice.ok ? 'result-correct' : 'result-wrong'} role="status">
            {notice.ok ? '✔ ' : '✘ '}
            {notice.text}
          </p>
        )}
      </section>
    </>
  );
}
