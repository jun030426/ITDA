import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { ROLE_HOME, isMemberRole } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";

/**
 * 인증 메일의 링크가 돌아오는 곳.
 * 링크는 두 가지 모양으로 올 수 있다.
 * ① ?token_hash=…&type=email : 메일 양식을 바꿨을 때. 어느 기기에서 눌러도 된다.
 * ② ?code=… : 슈퍼베이스 기본 양식. 가입한 그 브라우저에서 눌러야 바로 로그인된다.
 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const go = (pathname: string, notice?: string) => {
    const to = request.nextUrl.clone();
    to.pathname = pathname;
    to.search = "";
    if (notice) to.searchParams.set("notice", notice);
    return NextResponse.redirect(to);
  };

  const supabase = await createClient();
  if (!supabase || sp.get("error")) return go("/login", "link-invalid");

  const tokenHash = sp.get("token_hash");
  const type = sp.get("type") as EmailOtpType | null;
  const code = sp.get("code");

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (error) return go("/login", "link-invalid");
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    // 다른 기기에서 링크를 눌렀으면 여기서 실패한다. 인증은 이미 끝났으니 로그인하면 된다.
    if (error) return go("/login", "confirmed");
  } else {
    return go("/login", "link-invalid");
  }

  const { data } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  if (!sub) return go("/login", "confirmed");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", sub)
    .maybeSingle();
  return isMemberRole(profile?.role) ? go(ROLE_HOME[profile.role]) : go("/login", "confirmed");
}
