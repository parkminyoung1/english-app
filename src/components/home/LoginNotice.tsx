import { useSync } from '@/context/SyncContext';

/** 홈 화면의 로그인 안내. 로그인하지 않았을 때만 보인다. */
export function LoginNotice() {
  const { configured, authReady, email, signIn } = useSync();

  // 로그인 여부를 확인하기 전에는 그리지 않는다 (로그인한 사람에게 잠깐 보였다 사라지는 것을 막는다)
  if (!configured || !authReady || email !== null) return null;

  return (
    <aside className="login-notice" aria-label="로그인 안내">
      <p className="hint">
        로그인하면 진도가 계정에 저장돼서, 핸드폰과 PC에서 이어서 공부할 수 있어요. 지금까지의
        진도도 그대로 올라가요.
      </p>
      <button type="button" className="btn btn-small" onClick={() => void signIn()}>
        구글로 로그인
      </button>
    </aside>
  );
}
