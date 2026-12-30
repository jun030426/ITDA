import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Btn, Card, Chip, PageBody, PageTitle } from "@/components/ui";
import { getViewer } from "@/lib/auth";
import { days, fullDay, money, monthDay } from "@/lib/format";
import { STATUS_NAME, getStaffWorks, type Work } from "@/lib/projects";

export const metadata: Metadata = { title: "프로젝트 관리" };

type Next = { todo: boolean; text: string; action?: { href: string; label: string } };

/** 이 프로젝트에서 매니저가 다음에 할 일 */
function nextOf(w: Work): Next {
  const count = (state: string) => w.tasks.filter((t) => t.state === state).length;
  switch (w.status) {
    case "pending_client":
      return { todo: false, text: "의뢰자가 내 프로젝트 화면에서 확인하면 공개됩니다. 확인해 달라고 알려 주세요." };
    case "open":
    case "closed":
      return w.applicantCount > 0
        ? {
            todo: true,
            text: `지원 ${w.applicantCount}곳이 들어왔습니다. 2~4곳을 골라 의뢰자에게 추천합니다.`,
            action: { href: `/manager/applicants?p=${w.id}`, label: "지원자 보고 추천하기" },
          }
        : { todo: false, text: "아직 지원이 없습니다." };
    case "recommended":
      return {
        todo: false,
        text: `${w.applications.filter((a) => a.status === "recommended").length}곳을 추천했습니다. 의뢰자가 고르고 있습니다.`,
        action: { href: `/manager/applicants?p=${w.id}`, label: "추천 내용 보기" },
      };
    case "in_progress": {
      const checking = count("checking");
      const working = count("working");
      const stage = w.payments.find((p) => p.status === "waiting");
      const many = w.payments.length > 1;
      // 단계를 나눴으면 다음에 보고할 단계의 항목이 다 끝났는지 본다
      const stageLeft = stage ? w.tasks.filter((t) => t.stageNo === stage.stageNo && t.state !== "done").length : 0;
      if (many && stage && stageLeft === 0) {
        return {
          todo: true,
          text: `${stage.stageNo}단계(${stage.label})의 점검이 끝났습니다. 의뢰자에게 완료 보고를 보낼 수 있습니다.`,
          action: { href: `/manager/review?p=${w.id}`, label: "완료 보고 보내기" },
        };
      }
      if (checking > 0) {
        return {
          todo: true,
          text: `수행자가 확인을 요청한 항목이 ${checking}개 있습니다.`,
          action: { href: `/manager/review?p=${w.id}`, label: "항목 점검하기" },
        };
      }
      if (working === 0) {
        return {
          todo: true,
          text: "모든 항목의 점검이 끝났습니다. 의뢰자에게 완료 보고를 보낼 수 있습니다.",
          action: { href: `/manager/review?p=${w.id}`, label: "완료 보고 보내기" },
        };
      }
      return {
        todo: false,
        text: `수행자가 작업하고 있습니다. 남은 항목 ${working}개.`,
        action: { href: `/manager/review?p=${w.id}`, label: "점검 내용 보기" },
      };
    }
    case "reported": {
      const checking = count("checking");
      if (checking > 0) {
        return {
          todo: true,
          text: `의뢰자가 앞 단계를 확인하는 동안, 수행자가 다음 단계의 항목 ${checking}개에 확인을 요청했습니다.`,
          action: { href: `/manager/review?p=${w.id}`, label: "항목 점검하기" },
        };
      }
      return {
        todo: false,
        text: `완료 보고를 보냈습니다. 의뢰자의 확인 기한은 ${w.payment?.dueDate ? fullDay(w.payment.dueDate) : "10일"}까지입니다.`,
        action: { href: `/manager/review?p=${w.id}`, label: "점검 내용 보기" },
      };
    }
    case "done":
      return {
        todo: false,
        text: `의뢰자가 ${w.payment?.decidedAt ? fullDay(w.payment.decidedAt) : ""} 지급을 모두 승인했습니다. ${
          w.handover
            ? w.handover.receivedAt
              ? "소스코드와 계정 인도까지 끝났습니다."
              : "수행자가 소스코드와 계정을 넘겼고, 의뢰자가 확인하고 있습니다."
            : "수행자가 소스코드와 계정을 넘길 차례입니다."
        }`,
        action: { href: `/manager/review?p=${w.id}`, label: "점검 내용 보기" },
      };
  }
}

async function ProjectBoard() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/manager/projects");
  if (viewer.role !== "manager" && viewer.role !== "owner") redirect("/forbidden?need=manager");

  const works = await getStaffWorks();
  if (works === null) {
    return <Card className="text-sm text-danger">프로젝트를 불러오지 못했습니다. 잠시 뒤에 다시 열어 주세요.</Card>;
  }
  if (works.length === 0) {
    return (
      <Card className="flex flex-col items-start gap-4">
        <div>
          <p className="text-lg font-bold">아직 등록한 프로젝트가 없습니다</p>
          <p className="mt-1 text-sm text-muted">의뢰자와 상담한 내용으로 첫 프로젝트를 등록해 보세요.</p>
        </div>
        <Btn href="/manager/register">프로젝트 등록하기</Btn>
      </Card>
    );
  }

  // 매니저가 할 일이 있는 것을 위에 둔다
  const rows = works.map((w) => ({ w, next: nextOf(w) })).sort((a, b) => Number(b.next.todo) - Number(a.next.todo));
  const todoCount = rows.filter((r) => r.next.todo).length;

  return (
    <>
      <p className="text-sm text-muted">
        전체 <span className="font-bold text-navy">{works.length}건</span>
        <span className="mx-2 text-line">|</span>
        지금 할 일 <span className={`font-bold ${todoCount > 0 ? "text-teal" : "text-navy"}`}>{todoCount}건</span>
      </p>
      <ul className="flex flex-col gap-4">
        {rows.map(({ w, next }) => (
          <li key={w.id}>
            <Card className={`flex flex-col gap-4 ${next.todo ? "border-teal/40" : ""}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Chip kind={next.todo ? "solid" : w.status === "done" ? "ok" : "neutral"}>
                    {next.todo ? "할 일 있음" : STATUS_NAME[w.status]}
                  </Chip>
                  {next.todo ? <Chip kind="line">{STATUS_NAME[w.status]}</Chip> : null}
                  <Chip kind="line">{w.category}</Chip>
                </div>
                <p className="text-[13px] text-faint">{monthDay(w.createdAt)} 등록</p>
              </div>
              <div>
                <h2 className="text-xl font-bold">{w.title}</h2>
                <p className="mt-1 text-sm text-muted">
                  의뢰자 {w.clientEmail ?? w.clientLabel}
                  {w.contract ? ` · 수행자 ${w.applications.find((a) => a.id === w.contract?.applicationId)?.partnerEmail ?? w.contract.partnerLabel}` : ""}
                  <span className="mx-2 text-line">|</span>
                  {w.contract ? `계약 ${money(w.contract.amount)} · ${days(w.contract.period)}` : `예상 ${money(w.amount)} · ${days(w.period)}`}
                  <span className="mx-2 text-line">|</span>
                  과업 항목 {w.tasks.length}개
                </p>
              </div>
              <div
                className={`flex flex-col items-start justify-between gap-3 rounded-lg p-4 sm:flex-row sm:items-center ${next.todo ? "bg-teal-soft" : "bg-surface"}`}
              >
                <p className="text-sm">{next.text}</p>
                {next.action ? (
                  <Btn href={next.action.href} kind={next.todo ? "primary" : "ghost"} size="sm" className="shrink-0">
                    {next.action.label}
                  </Btn>
                ) : null}
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}

/**
 * 매니저의 프로젝트 관리 화면.
 * 눈이 가는 순서: ① 지금 할 일 건수 → ② "할 일 있음" 카드와 그 버튼 → ③ 기다리는 프로젝트.
 */
export default function ManagerProjectsPage() {
  return (
    <PageBody>
      <PageTitle
        title="프로젝트 관리"
        sub="등록한 프로젝트가 어디까지 왔는지, 지금 할 일이 무엇인지 봅니다."
        right={
          <Btn href="/manager/register" kind="inverse" size="sm">
            프로젝트 등록
          </Btn>
        }
      />
      <Suspense fallback={<p className="text-sm text-muted">불러오는 중…</p>}>
        <ProjectBoard />
      </Suspense>
    </PageBody>
  );
}
