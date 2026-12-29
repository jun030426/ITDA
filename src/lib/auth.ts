import { io } from "next/cache";
import { cache } from "react";
import { createClient } from "./supabase/server";
import { isMemberRole, type MemberRole } from "./roles";

export type Viewer = {
  id: string;
  email: string;
  role: MemberRole;
  name: string | null;
};

/**
 * 지금 로그인한 사람. 로그인하지 않았으면 null.
 * 쿠키를 읽으므로 화면에서는 <Suspense> 안에서만 부른다. 한 요청 안에서는 한 번만 읽는다.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  // 로그인 확인은 미리 그려 두지 않고 요청이 올 때마다 한다(토큰의 만료 시각을 지금 시각과 견준다).
  await io();
  const supabase = await createClient();
  if (!supabase) return null;

  const { data, error } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  if (error || !sub) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("email, role, name")
    .eq("id", sub)
    .maybeSingle();
  if (!profile || !isMemberRole(profile.role)) return null;

  return { id: sub, email: profile.email, role: profile.role, name: profile.name };
});
