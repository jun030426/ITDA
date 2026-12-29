import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * 서버에서 쓰는 슈퍼베이스 연결.
 * 환경 변수가 없으면 null을 돌려준다. 그때 화면은 "아직 연결 전"이라고 알린다.
 */
export function getSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
