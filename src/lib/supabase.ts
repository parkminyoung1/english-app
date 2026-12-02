import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';

const url: string | undefined = import.meta.env.VITE_SUPABASE_URL;
const key: string | undefined = import.meta.env.VITE_SUPABASE_KEY;

/**
 * Supabase 연결. 환경변수가 없으면 null이고, 앱은 기기 저장만으로 동작한다.
 * 주소가 #/ 로 시작하는 HashRouter와 겹치지 않도록 로그인 결과를 ?code= 로 받는 PKCE 방식을 쓴다.
 */
export const supabase: SupabaseClient | null =
  url && key ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null;
