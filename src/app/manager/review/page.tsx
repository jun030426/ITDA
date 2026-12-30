import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Chip, PageBody, PageTitle } from "@/components/ui";
import { getViewer } from "@/lib/auth";
import { fullDay } from "@/lib/format";
import { STATUS_NAME, getWork } from "@/lib/projects";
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
        dueDate={work.payment?.dueDate ? fullDay(work.payment.dueDate) : null}
        revisionCount={work.payment?.revisionCount ?? 0}
      />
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
