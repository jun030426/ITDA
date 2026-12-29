/** 회원 권한. DB의 public.profiles.role과 같은 값이다 */
export type MemberRole = "client" | "partner" | "manager" | "owner";

export const ROLE_NAME: Record<MemberRole, string> = {
  client: "의뢰자",
  partner: "수행자",
  manager: "매니저",
  owner: "대표자",
};

/** 로그인한 뒤 처음 가는 화면 */
export const ROLE_HOME: Record<MemberRole, string> = {
  client: "/client/projects",
  partner: "/projects",
  manager: "/manager/register",
  owner: "/owner/managers",
};

/** 주소의 첫 마디마다 들어갈 수 있는 권한. 대표자는 매니저 화면도 본다 */
const SECTION_ROLES: Record<string, MemberRole[]> = {
  client: ["client"],
  partner: ["partner"],
  manager: ["manager", "owner"],
  owner: ["owner"],
};

/** 이 주소에 들어가려면 필요한 권한. 누구나 보는 화면이면 null */
export function rolesFor(pathname: string): MemberRole[] | null {
  const section = pathname.split("/")[1] ?? "";
  return SECTION_ROLES[section] ?? null;
}

export function isMemberRole(v: unknown): v is MemberRole {
  return v === "client" || v === "partner" || v === "manager" || v === "owner";
}

/** 로그인 뒤 돌아갈 주소로 써도 되는지. 우리 사이트 안의 주소만 받는다 */
export function safeNext(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return null;
  return next;
}
