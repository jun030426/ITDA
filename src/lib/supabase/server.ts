import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * 로그인 쿠키를 읽고 쓰는 슈퍼베이스 연결. 서버에서만 쓴다.
 * 환경 변수가 없으면 null을 돌려준다.
 */
export async function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;

  const cookieStore = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // 화면을 그리는 중에는 쿠키를 쓸 수 없다. 로그인 쿠키 갱신은 proxy.ts가 맡는다.
        }
      },
    },
  });
}
