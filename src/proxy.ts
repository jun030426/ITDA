import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { ROLE_HOME, isMemberRole, rolesFor } from "@/lib/roles";

/**
 * 화면을 그리기 전에 두 가지를 한다.
 * ① 로그인 쿠키를 새로 고친다. ② 권한이 필요한 화면(/client, /partner, /manager, /owner)을 막는다.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const needs = rolesFor(pathname);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const hasSession = request.cookies.getAll().some((c) => c.name.startsWith("sb-"));

  const toLogin = () => {
    const to = request.nextUrl.clone();
    to.pathname = "/login";
    to.search = "";
    to.searchParams.set("next", pathname + search);
    return NextResponse.redirect(to);
  };

  // 로그인 쿠키가 없으면 슈퍼베이스에 물어볼 것이 없다.
  if (!url || !key || !hasSession) {
    return needs ? toLogin() : NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // createServerClient와 getClaims 사이에는 다른 코드를 넣지 않는다(슈퍼베이스 안내).
  const { data } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;

  if (!needs) return response;

  /** 새로 고친 로그인 쿠키를 들고 다른 화면으로 보낸다 */
  const redirectTo = (path: string, params?: Record<string, string>) => {
    const to = request.nextUrl.clone();
    to.pathname = path;
    to.search = "";
    Object.entries(params ?? {}).forEach(([k, v]) => to.searchParams.set(k, v));
    const res = NextResponse.redirect(to);
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  };

  if (!sub) return redirectTo("/login", { next: pathname + search });

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", sub)
    .maybeSingle();
  const role = profile?.role;
  if (!isMemberRole(role)) return redirectTo("/login", { next: pathname + search });

  if (!needs.includes(role)) {
    return redirectTo("/forbidden", { need: needs[0], home: ROLE_HOME[role] });
  }
  return response;
}

export const config = {
  matcher: [
    // 정적 파일과 그림은 건너뛴다.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?|css|js|map|txt|xml)$).*)",
  ],
};
