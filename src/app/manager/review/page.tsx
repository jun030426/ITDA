import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DueCard, HandoverList, StagePayments, afterFee } from "@/components/deal-parts";
import { ExtendForm } from "@/components/extend-form";
import { Timeline } from "@/components/timeline";
import { Card, CardTitle, Chip, PageBody, PageTitle } from "@/components/ui";
import { getViewer } from "@/lib/auth";
import { STATUS_NAME, getWork, signShots } from "@/lib/projects";
import { ReviewBoard } from "./review-board";

export const metadata: Metadata = { title: "항목별 점검" };

type Props = { searchParams: Promise<{ p?: string }> };

async function Review({ searchParams }: Props) {
  const { p } = await searchParams;
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/manager/projects");
  if (viewer.role !== "manager" && viewer.role !== "owner") redirect("/forbidden?need=manager");

  const work = await getWork(p);
  // 계약 전에는 점검할 것이 없다
  if (!work || !work.contract) redirect("/manager/projects");

  const partner =
    work.applications.find((a) => a.id === work.contract?.applicationId)?.partnerEmail ?? work.contract.partnerLabel;
  const shotUrls = await signShots(work.tasks.flatMap((t) => t.files.map((f) => f.path)));
  const active = work.status === "in_progress" || work.status === "reported";

  return (
    <PageBody>
      <PageTitle
        title="항목별 점검"
        sub={`${work.title} · 수행자 ${partner}가 확인을 요청한 항목을 먼저 점검합니다.`}
        right={<Chip kind={work.status === "done" ? "ok" : "line"}>{STATUS_NAME[work.status]}</Chip>}
      />
      <ReviewBoard
        projectId={work.id}
        tasks={work.tasks}
        status={work.status}
        payments={work.payments}
        shotUrls={shotUrls}
      />

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_340px]">
        <div className="flex min-w-0 flex-col gap-5">
          {work.status === "done" ? (
            <Card className="flex flex-col gap-4">
              <div>
                <CardTitle>소스코드와 계정 인도</CardTitle>
                <p className="mt-1 text-sm text-muted">마지막 지급 승인 뒤에 수행자가 넘기고, 의뢰자가 받았다고 확인합니다.</p>
              </div>
              {work.handover ? (
                <HandoverList handover={work.handover} />
              ) : (
                <p className="rounded-lg bg-surface px-4 py-3 text-sm text-muted">
                  아직 수행자가 넘긴 것을 적지 않았습니다. 수행자에게 진행 화면에서 적어 달라고 알려 주세요.
                </p>
              )}
            </Card>
          ) : null}
          <Suspense fallback={null}>
            <Timeline projectId={work.id} />
          </Suspense>
        </div>
        <div className="flex flex-col gap-5">
          <Card className="flex flex-col gap-4">
            <CardTitle>지급</CardTitle>
            <StagePayments
              payments={work.payments}
              note={`계약 금액에서 수수료 ${work.contract.feePercent}%를 빼면 수행자가 받는 금액은 ${afterFee(work.contract.amount, work.contract.feePercent)}입니다. 승인 기록만 남고 실제 돈은 이 사이트에서 오가지 않습니다.`}
            />
          </Card>
          <DueCard contract={work.contract} extensions={work.extensions} finished={work.status === "done"}>
            {active ? <ExtendForm projectId={work.id} /> : null}
          </DueCard>
        </div>
      </div>
      <Link href="/manager/projects" className="text-sm font-medium text-muted hover:text-navy">
        ← 프로젝트 관리로
      </Link>
    </PageBody>
  );
}

export default function ManagerReviewPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <PageBody>
          <PageTitle title="항목별 점검" sub="점검할 항목을 불러오는 중입니다." />
        </PageBody>
      }
    >
      <Review searchParams={searchParams} />
    </Suspense>
  );
}
