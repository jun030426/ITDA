import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Bar, Btn, Card, CardTitle, Chip, NextStep, PageBody, PageTitle, TaskList } from "@/components/ui";
import { fullDay, money } from "@/lib/format";
import type { Work, WorkTask } from "@/lib/projects";
import { loadClientWork } from "../load";

export const metadata: Metadata = { title: "프로젝트 진행" };

type Props = { searchParams: Promise<{ p?: string }> };

function TaskChip({ t }: { t: WorkTask }) {
  if (t.state === "done") {
    return t.result === "check" ? <Chip kind="warn">확인 필요</Chip> : <Chip kind="ok">매니저 점검 끝남</Chip>;
  }
  if (t.state === "checking") return <Chip kind="teal">매니저 점검 중</Chip>;
  return <Chip>{t.result === "check" ? "수정 중" : "작업 중"}</Chip>;
}

/** 지금 의뢰자가 알아야 할 한 가지 */
function Now({ work, done }: { work: Work; done: number }) {
  const pay = work.payment;
  if (work.status === "reported") {
    return (
      <NextStep
        title="완료 보고가 도착했습니다"
        body={`${pay?.dueDate ? `${fullDay(pay.dueDate)}까지 ` : ""}확인하고 지급을 결정해 주세요.`}
        action={<Btn href={`/client/report?p=${work.id}`}>완료 보고 열기</Btn>}
      />
    );
  }
  if (work.status === "done") {
    return (
      <NextStep
        label="끝남"
        title="지급을 승인했습니다"
        body="소스코드와 계정은 마지막 지급 승인 뒤에 넘겨받습니다."
        action={
          <Btn href={`/client/review?p=${work.id}`} kind="outline">
            점검 결과 보기
          </Btn>
        }
      />
    );
  }
  const revising = work.tasks.filter((t) => t.state === "working" && t.result === "check").length;
  return (
    <NextStep
      label="지금 상태"
      title={revising > 0 ? `수정을 요청한 항목 ${revising}개를 수행자가 고치고 있습니다` : "수행자가 작업하고 있습니다"}
      body={`매니저 점검이 끝난 항목 ${done} / ${work.tasks.length}개. 모든 항목의 점검이 끝나면 완료 보고를 보내 드립니다.`}
    />
  );
}

/**
 * 의뢰자가 보는 진행 화면.
 * 눈이 가는 순서: ① 다음 할 일과 버튼(맨 위) → ② 항목 진행 → ③ 지급 상태.
 */
async function Progress({ searchParams }: Props) {
  const { p } = await searchParams;
  const work = await loadClientWork(p);
  if (!work.contract) redirect("/client/projects");

  const total = work.tasks.length;
  const done = work.tasks.filter((t) => t.state === "done").length;
  const pay = work.payment;
  const payState =
    pay?.status === "approved" ? "승인함" : pay?.status === "requested" ? "확인 기다리는 중" : "완료 보고 전";

  return (
    <PageBody>
      <PageTitle title="프로젝트 진행" sub={`${work.title} · 수행자 ${work.contract.partnerLabel}`} />

      <Now work={work} done={done} />

      <div className="flex flex-col items-start gap-6 lg:flex-row">
        <Card className="flex w-full min-w-0 flex-1 flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle>과업 항목</CardTitle>
            <p className="text-sm text-muted">
              매니저 점검 <span className="font-bold text-navy">{done}</span> / {total}
            </p>
          </div>
          <Bar ratio={total ? done / total : 0} />
          <TaskList
            items={work.tasks.map((t) => ({
              no: t.no,
              name: t.name,
              right: <TaskChip t={t} />,
            }))}
          />
        </Card>

        <div className="flex w-full flex-col gap-4 lg:sticky lg:top-20 lg:w-[320px] lg:shrink-0">
          <Card className="flex flex-col gap-4">
            <div>
              <CardTitle>지급</CardTitle>
              <p className="mt-1 text-[13px] text-muted">
                단계별 지급의 단계 수와 비율은 아직 정하지 않았습니다. 지금은 계약 금액을 한 번에 승인하는 것으로 기록합니다.
              </p>
            </div>
            <div
              className={`flex items-center justify-between gap-3 rounded-lg px-4 py-3 text-sm ${
                pay?.status === "requested"
                  ? "border border-warn/40 bg-warn-soft font-bold"
                  : "border border-line text-muted"
              }`}
            >
              <span>{money(pay?.amount ?? work.contract.amount)}</span>
              <Chip kind={pay?.status === "approved" ? "ok" : pay?.status === "requested" ? "warn" : "neutral"}>
                {payState}
              </Chip>
            </div>
            {pay && pay.revisionCount > 0 ? (
              <p className="text-[13px] text-muted">수정을 요청한 횟수: {pay.revisionCount}번</p>
            ) : null}
          </Card>
          <div className="flex flex-wrap gap-2.5">
            <Btn href={`/client/contract?p=${work.id}`} kind="ghost" size="sm">
              계약 내용
            </Btn>
            {done > 0 ? (
              <Btn href={`/client/review?p=${work.id}`} kind="ghost" size="sm">
                점검 결과
              </Btn>
            ) : null}
          </div>
          <Link href="/client/projects" className="text-sm font-medium text-muted hover:text-navy">
            ← 내 프로젝트로
          </Link>
        </div>
      </div>
    </PageBody>
  );
}

export default function ProgressPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <PageBody>
          <PageTitle title="프로젝트 진행" sub="불러오는 중입니다." />
        </PageBody>
      }
    >
      <Progress searchParams={searchParams} />
    </Suspense>
  );
}
