import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { getWork } from "@/lib/projects";
import { ROLE_HOME } from "@/lib/roles";

/** 로그인한 의뢰자인지 확인한다. 아니면 다른 화면으로 보낸다 */
export async function requireClient() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/client/projects");
  if (viewer.role !== "client") {
    redirect(`/forbidden?need=client&home=${encodeURIComponent(ROLE_HOME[viewer.role])}`);
  }
  return viewer;
}

/** 주소의 프로젝트(?p=)를 읽는다. 내 프로젝트가 아니면 내 프로젝트 목록으로 보낸다 */
export async function loadClientWork(p: string | undefined) {
  const viewer = await requireClient();
  const work = await getWork(p);
  if (!work || work.clientId !== viewer.id) redirect("/client/projects");
  return work;
}
