import type { Metadata } from "next";
import { Suspense } from "react";
import { Btn, Card, Chip, PageBody, PageTitle, Steps } from "@/components/ui";
import { days, fullDay, money, monthDay } from "@/lib/format";
import { STATUS_NAME, getClientWorks, type Work } from "@/lib/projects";
import { requireClient } from "../load";

export const metadata: Metadata = { title: "내 프로젝트" };

const STAGES = ["등록", "지원자 추천", "계약", "진행", "확인과 지급"];

type Next = {
  stage: number;
  chip: string;
  /** 의뢰자가 지금 해야 할 일인지 */
  todo: boolean;
  text: string;
  action?: { href: string; label: string };
};

/** 이 프로젝트에서 의뢰자가 다음에 할 일 */
function nextOf(w: Work): Next {
  switch (w.status) {
    case "pending_client":
      return {
        stage: 0,
        chip: "확인 기다리는 중",
        todo: true,
        text: "매니저가 프로젝트를 등록했습니다. 내용을 확인하면 수행자 모집을 시작합니다.",
        action: { href: `/client/confirm?p=${w.id}`, label: "등록 내용 확인하기" },
      };
    case "open":
    case "closed":
      return {
        stage: 1,
        chip: STATUS_NAME[w.status],
        todo: false,
        text: `수행자를 모집하고 있습니다. 지금까지 지원 ${w.applicantCount}곳. 매니저가 2~4곳을 골라 추천해 드립니다.`,
        action: { href: `/projects/${w.id}`, label: "공고 보기" },
      };
    case "recommended":
      return {
        stage: 2,
        chip: "추천 도착",
        todo: true,
        text: `매니저가 ${w.applications.filter((a) => a.status === "recommended").length}곳을 추천했습니다. 비교하고 계약할 곳을 골라 주세요.`,
        action: { href: `/client/applicants?p=${w.id}`, label: "추천 지원자 비교하기" },
      };
    case "in_progress": {
      const done = w.tasks.filter((t) => t.state === "done").length;
      return {
        stage: 3,
        chip: "진행 중",
        todo: false,
        text: `수행자가 작업하고 있습니다. 매니저 점검 ${done} / ${w.tasks.length}개.`,
        action: { href: `/client/progress?p=${w.id}`, label: "진행 상황 보기" },
      };
    }
    case "reported":
      return {
        stage: 4,
        chip: "확인 기다리는 중",
        todo: true,
        text: `완료 보고가 도착했습니다. ${w.payment?.dueDate ? `${fullDay(w.payment.dueDate)}까지 ` : ""}확인하고 지급을 결정해 주세요.`,
        action: { href: `/client/report?p=${w.id}`, label: "완료 보고 열기" },
      };
    case "done":
      // 수행자가 넘긴 것을 적었으면 받았는지 확인할 차례다
      if (w.handover && !w.handover.receivedAt) {
        return {
          stage: 4,
          chip: "받았는지 확인",
          todo: true,
          text: "수행자가 소스코드와 계정을 넘겼다고 알렸습니다. 받은 것을 확인해 주세요.",
          action: { href: `/client/progress?p=${w.id}#handover`, label: "넘겨받은 것 확인하기" },
        };
      }
      return {
        stage: 4,
        chip: w.handover ? "끝남" : "지급 승인 끝남",
        todo: false,
        text: w.handover
          ? "지급 승인과 소스코드·계정 인도까지 끝났습니다."
          : `${w.payment?.decidedAt ? `${fullDay(w.payment.decidedAt)}에 ` : ""}지급을 모두 승인했습니다. 수행자가 소스코드와 계정을 넘기면 알려 드립니다.`,
        action: { href: `/client/progress?p=${w.id}`, label: "진행 화면 보기" },
      };
  }
}

async function MyProjects() {
  const viewer = await requireClient();
  const works = await getClientWorks(viewer.id);

  if (works === null) {
    return <Card className="text-sm text-danger">프로젝트를 불러오지 못했습니다. 잠시 뒤에 다시 열어 주세요.</Card>;
  }
  if (works.length === 0) {
    return (
      <Card className="flex flex-col items-start gap-4">
        <div>
          <p className="text-lg font-bold">아직 프로젝트가 없습니다</p>
          <p className="mt-1 text-sm text-muted">
            상담을 신청하면 매니저가 연락드리고, 상담한 내용으로 프로젝트를 등록해 드립니다. 등록되면 여기에 나타납니다.
          </p>
        </div>
        <Btn href="/consult">상담 신청하기</Btn>
      </Card>
    );
  }

  // 지금 할 일이 있는 프로젝트를 위에 둔다
  const rows = works.map((w) => ({ w, next: nextOf(w) })).sort((a, b) => Number(b.next.todo) - Number(a.next.todo));

  return (
    <ul className="flex flex-col gap-5">
      {rows.map(({ w, next }) => (
        <li key={w.id}>
          <Card className={`flex flex-col gap-5 ${next.todo ? "border-teal/40" : ""}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Chip kind={next.todo ? "warn" : w.status === "done" ? "ok" : "neutral"}>{next.chip}</Chip>
                <Chip kind="line">{w.category}</Chip>
              </div>
              <p className="text-sm text-muted">
                {w.contract
                  ? `수행자 ${w.contract.partnerLabel} · 계약 ${money(w.contract.amount)} · ${days(w.contract.period)}`
                  : `${monthDay(w.createdAt)} 등록 · 예상 ${money(w.amount)} · ${days(w.period)}`}
              </p>
            </div>
            <h2 className="text-xl font-bold">{w.title}</h2>
            <Steps labels={STAGES} current={next.stage} />
            <div
              className={`flex flex-col items-start justify-between gap-4 rounded-lg p-5 sm:flex-row sm:items-center ${next.todo ? "bg-teal-soft" : "bg-surface"}`}
            >
              <div>
                <p className={`font-bold ${next.todo ? "text-teal" : "text-muted"}`}>
                  {next.todo ? "다음 할 일" : "지금 상태"}
                </p>
                <p className="mt-0.5 text-sm">{next.text}</p>
              </div>
              {next.action ? (
                <Btn href={next.action.href} kind={next.todo ? "primary" : "ghost"} className="shrink-0">
                  {next.action.label}
                </Btn>
              ) : null}
            </div>
            {w.contract ? (
              <div className="flex flex-wrap gap-2.5">
                <Btn href={`/client/applicants?p=${w.id}`} kind="ghost" size="sm">
                  추천 지원자
                </Btn>
                <Btn href={`/client/contract?p=${w.id}`} kind="ghost" size="sm">
                  계약 내용
                </Btn>
                <Btn href={`/client/progress?p=${w.id}`} kind="ghost" size="sm">
                  진행 상황
                </Btn>
              </div>
            ) : null}
          </Card>
        </li>
      ))}
    </ul>
  );
}

/**
 * 의뢰자의 내 프로젝트.
 * 눈이 가는 순서: ① 프로젝트 이름과 단계 → ② "다음 할 일"과 그 버튼 → ③ 다른 화면으로 가는 작은 버튼.
 */
export default function MyProjectsPage() {
  return (
    <PageBody>
      <PageTitle
        title="내 프로젝트"
        sub="지금 어디까지 왔는지, 다음에 할 일이 무엇인지 봅니다."
        right={
          <Btn href="/consult" kind="outline" size="sm">
            새 상담 신청
          </Btn>
        }
      />
      <Suspense fallback={<p className="text-sm text-muted">불러오는 중…</p>}>
        <MyProjects />
      </Suspense>
    </PageBody>
  );
}
