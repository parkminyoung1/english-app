import { useState } from 'react';
import { ProgressBar } from '@/components/common/ProgressBar';
import { MissionRun } from '@/components/mission/MissionRun';
import { useAppData } from '@/context/AppDataContext';
import { useMissions } from '@/hooks/useMissions';
import type { Mission } from '@/lib/mission';
import { CATEGORY_LABEL } from '@/types';

/** 상황 미션 목록(도장판)과 미션 진행 */
export function MissionsPage() {
  const { settings, updateSettings } = useAppData();
  const { missions, completed, completedCount } = useMissions();
  const [active, setActive] = useState<Mission | null>(null);

  const handleComplete = (mission: Mission) => {
    if (completed.has(mission.id)) return;
    void updateSettings({ completedMissions: [...settings.completedMissions, mission.id] });
  };

  if (active !== null) {
    return (
      <MissionRun
        key={active.id}
        mission={active}
        alreadyDone={completed.has(active.id)}
        onComplete={() => handleComplete(active)}
        onExit={() => setActive(null)}
      />
    );
  }

  return (
    <>
      <h1>상황 미션</h1>
      <p className="muted">
        상황 하나를 단어 → 문장 → 퀴즈 순서로 끝내면 도장을 받아요. 퀴즈를 모두 맞혀야 해요.
      </p>
      <section className="panel" aria-labelledby="stamp-title">
        <h2 id="stamp-title">모은 도장</h2>
        <p className="stat-number">
          {completedCount} <small>/ {missions.length}개</small>
        </p>
        <ProgressBar value={completedCount} max={missions.length} label="모은 도장" />
      </section>

      <ul className="mission-grid">
        {missions.map((mission) => {
          const done = completed.has(mission.id);
          return (
            <li key={mission.id}>
              <button type="button" className="btn mission-card" onClick={() => setActive(mission)}>
                <span className={done ? 'stamp stamp-done' : 'stamp'} aria-hidden="true">
                  {mission.icon}
                </span>
                <strong>{mission.title}</strong>
                <small>
                  레벨 {mission.level} · {CATEGORY_LABEL[mission.category]}
                </small>
                <small>
                  단어 {mission.words.length} · 문장 {mission.sentences.length}
                </small>
                <span className={done ? 'result-correct' : 'hint'}>
                  {done ? '✔ 도장 받음' : '아직 안 함'}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
