import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Card, CardTitle, PageBody, PageTitle } from "@/components/ui";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ManagerForm } from "./manager-form";

export const metadata: Metadata = { title: "매니저 계정" };

const DAY = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "long",
  day: "numeric",
});

/** 매니저 계정 목록. 대표자만 읽을 수 있다(DB 규칙도 같다) */
async function ManagerList() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/owner/managers");
  if (viewer.role !== "owner") redirect("/forbidden?need=owner");

  const supabase = await createClient();
  const { data, error } = supabase
    ? await supabase
        .from("profiles")
        .select("id, email, name, created_at")
        .eq("role", "manager")
        .order("created_at", { ascending: false })
    : { data: null, error: null };

  if (error || !data) {
    return <p className="text-sm text-danger">목록을 불러오지 못했습니다. 잠시 뒤에 다시 열어 주세요.</p>;
  }
  if (data.length === 0) {
    return <p className="text-sm text-muted">아직 만든 매니저 계정이 없습니다.</p>;
  }
  return (
    <ul className="divide-y divide-line border-y border-line">
      {data.map((m) => (
        <li key={m.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3.5">
          <div className="min-w-0">
            <p className="font-bold">{m.name ?? "이름 없음"}</p>
            <p className="truncate text-sm text-muted">{m.email}</p>
          </div>
          <p className="text-[13px] text-faint">{DAY.format(new Date(m.created_at))} 만듦</p>
        </li>
      ))}
    </ul>
  );
}

/**
 * 대표자의 매니저 계정 화면.
 * 눈이 가는 순서: ① 왼쪽의 계정 만들기(할 일) → ② 오른쪽의 지금 있는 매니저 목록(확인).
 */
export default function ManagersPage() {
  return (
    <PageBody>
      <PageTitle
        title="매니저 계정"
        sub="매니저는 직접 가입하지 않습니다. 대표자가 여기서 계정을 만들어 줍니다."
      />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <ManagerForm />
        <Card className="flex flex-col gap-4">
          <CardTitle>지금 있는 매니저</CardTitle>
          <Suspense fallback={<p className="text-sm text-muted">불러오는 중…</p>}>
            <ManagerList />
          </Suspense>
        </Card>
      </div>
    </PageBody>
  );
}
