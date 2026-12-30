import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Btn, Card, Chip, PageBody, PageTitle } from "@/components/ui";
import { getViewer } from "@/lib/auth";
import { fullDay } from "@/lib/format";
import { CONSULT_STATUS_NAME, getRecentConsultations, type ConsultStatus } from "@/lib/projects";
import { HandleForm } from "./handle-form";

export const metadata: Metadata = { title: "상담 신청" };

const CHIP: Record<ConsultStatus, "solid" | "teal" | "ok" | "neutral"> = {
  new: "solid",
  contacted: "teal",
  registered: "ok",
  closed: "neutral",
};

/**
 * 매니저가 상담 신청을 처리하는 화면.
 * 눈이 가는 순서: ① 새 신청 건수 → ② 새 신청 카드(위쪽) → ③ 연락처와 하고 싶은 말 → ④ 프로젝트 등록 버튼.
 */
async function Consults() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/manager/consults");
  if (viewer.role !== "manager" && viewer.role !== "owner") redirect("/forbidden?need=manager");

  const consults = await getRecentConsultations(200);
  if (consults === null) {
    return <Card className="text-sm text-danger">상담 신청을 불러오지 못했습니다. 잠시 뒤에 다시 열어 주세요.</Card>;
  }
  if (consults.length === 0) {
    return (
      <Card>
        <p className="text-lg font-bold">아직 들어온 상담 신청이 없습니다</p>
        <p className="mt-1 text-sm text-muted">사이트의 상담 신청 양식으로 들어오면 여기에 나타납니다.</p>
      </Card>
    );
  }

  // 아직 처리하지 않은 것을 위에 둔다
  const rank: Record<ConsultStatus, number> = { new: 0, contacted: 1, registered: 2, closed: 3 };
  const rows = [...consults].sort((a, b) => rank[a.status] - rank[b.status]);
  const fresh = consults.filter((c) => c.status === "new").length;

  return (
    <>
      <p className="text-sm text-muted">
        전체 <span className="font-bold text-navy">{consults.length}건</span>
        <span className="mx-2 text-line">|</span>새 신청{" "}
        <span className={`font-bold ${fresh > 0 ? "text-teal" : "text-navy"}`}>{fresh}건</span>
      </p>
      <ul className="flex flex-col gap-4">
        {rows.map((c) => (
          <li key={c.id}>
            <Card className={`flex flex-col gap-4 ${c.status === "new" ? "border-teal/40" : ""}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Chip kind={CHIP[c.status]}>{CONSULT_STATUS_NAME[c.status]}</Chip>
                  {c.isGovFunded ? <Chip kind="line">정부지원</Chip> : null}
                </div>
                <p className="text-[13px] text-faint">{fullDay(c.createdAt)} 신청</p>
              </div>
              <div>
                <h2 className="text-xl font-bold">
                  {c.name} <span className="text-base font-medium text-muted">· {c.phone}</span>
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {c.contactTime ? `연락하기 좋은 때: ${c.contactTime}` : "연락하기 좋은 때를 적지 않았습니다."}
                  <span className="mx-2 text-line">|</span>
                  {c.userEmail ? `가입한 계정: ${c.userEmail}` : "로그인하지 않고 신청했습니다."}
                </p>
              </div>
              <p className="rounded-lg bg-surface p-4 text-sm whitespace-pre-line">{c.wish}</p>
              <HandleForm id={c.id} status={c.status} memo={c.memo} />
              {c.status === "registered" && c.projectId ? (
                <p className="text-sm text-muted">이 상담으로 프로젝트를 등록했습니다. 프로젝트 관리에서 볼 수 있습니다.</p>
              ) : c.status !== "closed" ? (
                <div className="flex flex-col items-start justify-between gap-3 rounded-lg bg-teal-soft p-4 sm:flex-row sm:items-center">
                  <p className="text-sm">
                    상담이 끝났으면 이 내용으로 프로젝트를 등록합니다. 의뢰자가 먼저 회원가입해야 합니다.
                  </p>
                  <Btn href={`/manager/register?c=${c.id}`} size="sm" className="shrink-0">
                    이 상담으로 프로젝트 등록
                  </Btn>
                </div>
              ) : null}
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function ManagerConsultsPage() {
  return (
    <PageBody>
      <PageTitle title="상담 신청" sub="사이트로 들어온 상담 신청을 보고, 연락한 내용을 적어 둡니다." />
      <Suspense fallback={<p className="text-sm text-muted">불러오는 중…</p>}>
        <Consults />
      </Suspense>
    </PageBody>
  );
}
