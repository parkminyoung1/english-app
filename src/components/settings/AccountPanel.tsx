import { SYNC_STATUS, useSync } from '@/context/SyncContext';
import type { SyncStatus } from '@/context/SyncContext';

function describeStatus(status: SyncStatus, lastSyncedAt: Date | null): string {
  if (status === SYNC_STATUS.SYNCING) return '동기화하는 중…';
  if (status === SYNC_STATUS.ERROR) {
    return '✘ 동기화하지 못했어요. 인터넷 연결을 확인해 주세요. 진도는 이 기기에 그대로 있어요.';
  }
  if (lastSyncedAt === null) return '곧 동기화해요.';
  const time = lastSyncedAt.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
  return `✔ ${time}에 동기화했어요.`;
}

/** 설정 화면의 계정 영역: 구글 로그인, 동기화 상태, 로그아웃 */
export function AccountPanel() {
  const { configured, email, status, lastSyncedAt, signIn, signOut, syncNow } = useSync();

  if (!configured) return null;

  const signedIn = email !== null;
  const syncing = status === SYNC_STATUS.SYNCING;

  return (
    <section className="panel" aria-labelledby="account-setting">
      <h2 id="account-setting">계정</h2>
      {signedIn ? (
        <>
          <p>{email}</p>
          <p
            className={status === SYNC_STATUS.ERROR ? 'result-wrong' : 'muted'}
            role="status"
          >
            {describeStatus(status, lastSyncedAt)}
          </p>
          <button
            type="button"
            className="btn btn-block"
            disabled={syncing}
            onClick={() => void syncNow()}
          >
            지금 동기화
          </button>
          <button type="button" className="btn btn-block" onClick={() => void signOut()}>
            로그아웃
          </button>
          <p className="hint">로그아웃해도 이 기기의 진도는 지워지지 않아요.</p>
        </>
      ) : (
        <>
          <p className="muted">
            로그인하면 진도가 계정에 저장돼서, 핸드폰과 PC에서 이어서 공부할 수 있어요. 지금까지의
            진도도 그대로 올라가요.
          </p>
          <button type="button" className="btn btn-primary btn-block" onClick={() => void signIn()}>
            구글로 로그인
          </button>
        </>
      )}
    </section>
  );
}
