import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { fetchRemote, pushRemote } from '@/lib/remote';
import { supabase } from '@/lib/supabase';
import { mergeSnapshots, replaceWithRemote } from '@/lib/sync';
import { useAppData } from './AppDataContext';

export const SYNC_STATUS = {
  IDLE: 'idle',
  SYNCING: 'syncing',
  ERROR: 'error',
} as const;

export type SyncStatus = (typeof SYNC_STATUS)[keyof typeof SYNC_STATUS];

interface SyncData {
  /** Supabase 연결 정보가 설정돼 있는지 */
  configured: boolean;
  /** 로그인 여부 확인이 끝났는지 (끝나기 전에는 email이 null이어도 로그인 전이라고 단정할 수 없다) */
  authReady: boolean;
  /** 로그인한 계정의 이메일. 로그인하지 않았으면 null */
  email: string | null;
  status: SyncStatus;
  lastSyncedAt: Date | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<void>;
}

/** 이 기기의 진도가 어느 계정 것인지 기억한다 (다른 계정으로 로그인하면 섞지 않기 위해) */
const OWNER_KEY = 'english-app:sync-user';
/** 답할 때마다 서버에 보내지 않도록, 마지막 변경 뒤 이만큼 기다렸다가 한 번에 동기화한다 */
const SYNC_DELAY_MS = 3000;

const SyncContext = createContext<SyncData | null>(null);

interface SignedInUser {
  id: string;
  email: string | null;
}

interface SyncProviderProps {
  children: ReactNode;
}

export function SyncProvider({ children }: SyncProviderProps) {
  const { ready, progress, daily, settings, exportSnapshot, importSnapshot } = useAppData();
  const { openedLevel } = settings;
  const [user, setUser] = useState<SignedInUser | null>(null);
  const [authReady, setAuthReady] = useState(supabase === null);
  const [status, setStatus] = useState<SyncStatus>(SYNC_STATUS.IDLE);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  // 동기화 도중에도 항상 가장 최근 진도를 읽기 위해 ref에 담아 둔다
  const snapshotRef = useRef(exportSnapshot);
  snapshotRef.current = exportSnapshot;
  const runningRef = useRef(false);
  /** 동기화 결과를 기기에 반영한 직후의 변경은 다시 동기화하지 않는다 */
  const applyingRef = useRef(false);

  const userId = user?.id ?? null;

  useEffect(() => {
    if (!supabase) return;
    const toUser = (source: { id: string; email?: string } | undefined): SignedInUser | null =>
      source ? { id: source.id, email: source.email ?? null } : null;

    void supabase.auth
      .getSession()
      .then(({ data }) => setUser(toUser(data.session?.user)))
      // 확인에 실패해도 로그인 전 상태로 계속 쓸 수 있게 한다
      .catch(() => undefined)
      .finally(() => setAuthReady(true));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(toUser(session?.user));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const syncNow = useCallback(async () => {
    if (!supabase || userId === null || runningRef.current) return;
    runningRef.current = true;
    setStatus(SYNC_STATUS.SYNCING);
    try {
      const remote = await fetchRemote(supabase);
      const owner = localStorage.getItem(OWNER_KEY);
      const otherAccount = owner !== null && owner !== userId;
      const result = otherAccount
        ? replaceWithRemote(snapshotRef.current(), remote)
        : mergeSnapshots(snapshotRef.current(), remote);

      await pushRemote(supabase, userId, result.toPush);

      // 서버와 주고받는 사이에 사용자가 답한 카드가 있으면 그 답을 잃지 않게 한 번 더 합친다
      const final = otherAccount
        ? result
        : mergeSnapshots(snapshotRef.current(), {
            ...result.merged,
            openedLevel: result.merged.settings.openedLevel,
          });
      if (final.localChanged) {
        applyingRef.current = true;
        await importSnapshot(final.merged);
      }

      localStorage.setItem(OWNER_KEY, userId);
      setLastSyncedAt(new Date());
      setStatus(SYNC_STATUS.IDLE);
    } catch {
      // 오프라인이거나 서버 오류. 진도는 기기에 남아 있고 다음 동기화 때 다시 올라간다.
      setStatus(SYNC_STATUS.ERROR);
    } finally {
      runningRef.current = false;
    }
  }, [userId, importSnapshot]);

  // 로그인 직후, 앱을 열었을 때, 진도나 열린 레벨이 바뀌었을 때 잠시 뒤 동기화한다
  useEffect(() => {
    if (!ready || userId === null) return;
    if (applyingRef.current) {
      applyingRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => void syncNow(), SYNC_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [ready, userId, progress, daily, openedLevel, syncNow]);

  // 인터넷이 다시 연결되면 밀린 진도를 올린다
  useEffect(() => {
    const handleOnline = () => void syncNow();
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [syncNow]);

  const signIn = useCallback(async () => {
    if (!supabase) return;
    // 로그인 뒤 지금 주소(#/ 앞부분)로 돌아온다. 이 주소는 Supabase의 Redirect URLs에 등록돼 있어야 한다.
    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    // 기기에 저장된 진도는 지우지 않는다. 로그아웃해도 이어서 공부할 수 있다.
    await supabase.auth.signOut();
    setLastSyncedAt(null);
    setStatus(SYNC_STATUS.IDLE);
  }, []);

  const value = useMemo<SyncData>(
    () => ({
      configured: supabase !== null,
      authReady,
      email: user?.email ?? null,
      status,
      lastSyncedAt,
      signIn,
      signOut,
      syncNow,
    }),
    [authReady, user, status, lastSyncedAt, signIn, signOut, syncNow],
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync(): SyncData {
  const value = useContext(SyncContext);
  if (value === null) {
    throw new Error('SyncProvider 안에서만 사용할 수 있습니다.');
  }
  return value;
}
