import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ReviewCards, type ReviewItem } from "@/components/review-cards";
import { Btn, Card, PageBody, PageTitle } from "@/components/ui";
import { money } from "@/lib/format";
import { signShots } from "@/lib/projects";
import { loadClientWork } from "../load";

export const metadata: Metadata = { title: "점검 결과" };

type Props = { searchParams: Promise<{ p?: string }> };

async function Review({ searchParams }: Props) {
  const { p } = await searchParams;
  const work = await loadClientWork(p);
  if (!work.contract) redirect("/client/projects");

  // 매니저가 점검을 끝낸 항목만 보여 준다
  const urls = await signShots(work.tasks.flatMap((t) => t.files.map((f) => f.path)));
  const items: ReviewItem[] = work.tasks.flatMap((t) =>
    t.state === "done" && t.result
      ? [
          {
            no: t.no,
            name: t.name,
            how: t.how,
            result: t.result,
            note: t.note,
            shots: t.files.flatMap((f) => (urls[f.path] ? [urls[f.path]] : [])),
          },
        ]
      : [],
  );
  const rest = work.tasks.length - items.length;

  return (
    <PageBody>
      <PageTitle
        title="점검 결과"
        sub={
          rest > 0
            ? `${work.title} · 매니저가 점검을 끝낸 ${items.length}개 항목입니다. 남은 항목 ${rest}개.`
            : `${work.title} · 매니저가 항목마다 먼저 점검했습니다.`
        }
      />
      {items.length === 0 ? (
        <Card className="flex flex-col items-start gap-4">
          <p className="text-sm text-muted">아직 매니저가 점검을 끝낸 항목이 없습니다.</p>
          <Btn href={`/client/progress?p=${work.id}`} kind="outline" size="sm">
            진행 상황으로
          </Btn>
        </Card>
      ) : (
        <ReviewCards
          items={items}
          amount={money(work.payment?.amount ?? work.contract.amount)}
          actionHref={work.status === "reported" ? `/client/payment?p=${work.id}` : `/client/progress?p=${work.id}`}
          actionLabel={work.status === "reported" ? "지급 결정하러 가기" : "진행 상황으로"}
        />
      )}
    </PageBody>
  );
}

export default function ReviewPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <PageBody>
          <PageTitle title="점검 결과" sub="불러오는 중입니다." />
        </PageBody>
      }
    >
      <Review searchParams={searchParams} />
    </Suspense>
  );
}
