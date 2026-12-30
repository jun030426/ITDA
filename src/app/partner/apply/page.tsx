import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Btn, Card, PageBody, PageTitle } from "@/components/ui";
import { getViewer } from "@/lib/auth";
import { days, daysUntil, money } from "@/lib/format";
import { getWork } from "@/lib/projects";
import { ApplyForm } from "./apply-form";

export const metadata: Metadata = { title: "지원하기" };

type Props = { searchParams: Promise<{ p?: string }> };

async function Apply({ searchParams }: Props) {
  const { p } = await searchParams;
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/projects");
  if (viewer.role !== "partner") redirect("/forbidden?need=partner");

  const work = await getWork(p);
  if (!work) redirect("/projects");

  const mine = work.applications.find((a) => a.partnerId === viewer.id);
  const closed =
    work.isSample || work.status !== "open" || (work.deadline !== null && daysUntil(work.deadline) < 0);

  if (mine || closed) {
    return (
      <PageBody>
        <PageTitle title="지원하기" sub={work.title} />
        <Card className="flex flex-col items-start gap-4">
          <div>
            <p className="text-lg font-bold">
              {mine
                ? "이미 지원한 프로젝트입니다"
                : work.isSample
                  ? "예시 공고에는 지원할 수 없습니다"
                  : "지금은 지원을 받지 않는 프로젝트입니다"}
            </p>
            <p className="mt-1 text-sm text-muted">
              {mine
                ? "지원서가 어디까지 갔는지는 내 지원과 진행 화면에서 볼 수 있습니다."
                : "모집 중인 다른 프로젝트를 찾아보세요."}
            </p>
          </div>
          {mine ? <Btn href="/partner/progress">내 지원과 진행 보기</Btn> : <Btn href="/projects">프로젝트 찾기로</Btn>}
        </Card>
      </PageBody>
    );
  }

  return (
    <PageBody>
      <PageTitle title="지원하기" sub={`${work.title} · 과업 항목마다 답을 적습니다.`} />
      <ApplyForm
        projectId={work.id}
        title={work.title}
        amount={money(work.amount)}
        period={days(work.period)}
        tasks={work.tasks.map(({ no, name, how }) => ({ no, name, how }))}
      />
    </PageBody>
  );
}

export default function ApplyPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <PageBody>
          <PageTitle title="지원하기" sub="프로젝트를 불러오는 중입니다." />
        </PageBody>
      }
    >
      <Apply searchParams={searchParams} />
    </Suspense>
  );
}
