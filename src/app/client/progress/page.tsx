import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActionButton } from "@/components/action-button";
import { DueCard, HandoverList, StagePayments } from "@/components/deal-parts";
import { Timeline } from "@/components/timeline";
import { Bar, Btn, Card, CardTitle, Chip, NextStep, PageBody, PageTitle, TaskList } from "@/components/ui";
import { fullDay } from "@/lib/format";
import { confirmHandover } from "@/lib/project-actions";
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
  const many = work.payments.length > 1;
  if (work.status === "reported") {
    return (
      <NextStep
        title={many && pay ? `${pay.stageNo}단계(${pay.label}) 완료 보고가 도착했습니다` : "완료 보고가 도착했습니다"}
        body={`${pay?.dueDate ? `${fullDay(pay.dueDate)}까지 ` : ""}확인하고 지급을 결정해 주세요.`}
        action={<Btn href={`/client/report?p=${work.id}`}>완료 보고 열기</Btn>}
      />
    );
  }
  if (work.status === "done") {
    if (work.handover && !work.handover.receivedAt) {
      return (
        <NextStep
          title="수행자가 소스코드와 계정을 넘겼습니다"
          body="받은 것을 확인한 뒤, 아래에서 받았다고 눌러 주세요."
          action={<Btn href="#handover">넘겨받은 것 보기</Btn>}
        />
      );
    }
    return (
      <NextStep
        label="끝남"
        title={work.handover ? "소스코드와 계정까지 넘겨받았습니다" : "지급을 모두 승인했습니다"}
        body={
          work.handover
            ? "이 프로젝트는 끝났습니다."
            : "수행자가 소스코드와 계정을 넘기면 알림을 드리고, 이 화면에서 확인합니다."
        }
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
      body={
        many && pay
          ? `매니저 점검이 끝난 항목 ${done} / ${work.tasks.length}개. ${pay.stageNo}단계(${pay.label})의 항목 점검이 끝나면 완료 보고를 보내 드립니다.`
          : `매니저 점검이 끝난 항목 ${done} / ${work.tasks.length}개. 모든 항목의 점검이 끝나면 완료 보고를 보내 드립니다.`
      }
    />
  );
}

/**
 * 의뢰자가 보는 진행 화면.
 * 눈이 가는 순서: ① 다음 할 일과 버튼(맨 위) → ② 항목 진행 → ③ 지급과 납기 → ④ 진행 기록.
 */
async function Progress({ searchParams }: Props) {
  const { p } = await searchParams;
  const work = await loadClientWork(p);
  if (!work.contract) redirect("/client/projects");

  const total = work.tasks.length;
  const done = work.tasks.filter((t) => t.state === "done").length;
  const many = work.stages.length > 1;
  const groups = many
    ? work.stages.map((s) => ({ title: `${s.no}단계 ${s.name}`, tasks: work.tasks.filter((t) => t.stageNo === s.no) }))
    : [{ title: "", tasks: work.tasks }];

  return (
    <PageBody>
      <PageTitle title="프로젝트 진행" sub={`${work.title} · 수행자 ${work.contract.partnerLabel}`} />

      <Now work={work} done={done} />

      <div className="flex flex-col items-start gap-6 lg:flex-row">
        <div className="flex w-full min-w-0 flex-1 flex-col gap-6">
          <Card className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle>과업 항목</CardTitle>
              <p className="text-sm text-muted">
                매니저 점검 <span className="font-bold text-navy">{done}</span> / {total}
              </p>
            </div>
            <Bar ratio={total ? done / total : 0} />
            {groups.map((g) => (
              <section key={g.title} className="flex flex-col gap-2">
                {g.title ? <h3 className="text-sm font-bold text-muted">{g.title}</h3> : null}
                <TaskList
                  items={g.tasks.map((t) => ({
                    no: t.no,
                    name: t.name,
                    right: <TaskChip t={t} />,
                  }))}
                />
              </section>
            ))}
          </Card>

          {work.status === "done" ? (
            <Card className="flex scroll-mt-24 flex-col gap-4">
              <div id="handover" className="scroll-mt-24">
                <CardTitle>소스코드와 계정 넘겨받기</CardTitle>
                <p className="mt-1 text-sm text-muted">마지막 지급 승인 뒤에 수행자가 넘긴 것을 여기에 적습니다.</p>
              </div>
              {work.handover ? (
                <>
                  <HandoverList handover={work.handover} />
                  {work.handover.receivedAt ? null : (
                    <div className="flex flex-col gap-2 rounded-lg bg-teal-soft p-4">
                      <ActionButton action={confirmHandover} fields={{ p: work.id }} pendingLabel="확인하는 중" block={false}>
                        모두 받았습니다
                      </ActionButton>
                      <p className="text-[13px] text-muted">
                        적힌 것을 실제로 받았는지 확인한 뒤에 눌러 주세요. 받지 못한 것이 있으면 누르지 말고 매니저에게 알려
                        주세요.
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <p className="rounded-lg bg-surface px-4 py-3 text-sm text-muted">
                  아직 수행자가 넘긴 것을 적지 않았습니다. 적으면 알림을 드립니다.
                </p>
              )}
            </Card>
          ) : null}

          <Suspense fallback={null}>
            <Timeline projectId={work.id} />
          </Suspense>
        </div>

        <div className="flex w-full flex-col gap-4 lg:sticky lg:top-20 lg:w-[320px] lg:shrink-0">
          <Card className="flex flex-col gap-4">
            <CardTitle>지급</CardTitle>
            <StagePayments
              payments={work.payments}
              note={`부가세 ${work.contract.vatPercent}%는 따로입니다. 지금은 승인한 기록만 남고, 이 사이트에서 실제 돈이 오가지는 않습니다.`}
            />
          </Card>
          <DueCard contract={work.contract} extensions={work.extensions} finished={work.status === "done"} />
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
