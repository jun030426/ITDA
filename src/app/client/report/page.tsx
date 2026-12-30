import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Card, CardStage, KV } from "@/components/ui";
import { fullDay, money } from "@/lib/format";
import { loadClientWork } from "../load";

export const metadata: Metadata = { title: "완료 보고" };

type Props = { searchParams: Promise<{ p?: string }> };

/**
 * 완료 보고 화면.
 * 두 버튼은 크기와 모양이 같다. 어느 쪽도 권하지 않는다(가설 실험 기준).
 */
async function Report({ searchParams }: Props) {
  const { p } = await searchParams;
  const work = await loadClientWork(p);
  if (!work.contract) redirect("/client/projects");
  if (work.status !== "reported") redirect(`/client/progress?p=${work.id}`);

  // 단계를 나눴으면 이번에 보고받은 단계의 항목만 센다
  const pay = work.payment;
  const many = work.payments.length > 1;
  const count = many && pay ? work.tasks.filter((t) => t.stageNo === pay.stageNo).length : work.tasks.length;

  // 두 버튼이 똑같이 보이도록 같은 모양 하나만 쓴다
  const same =
    "inline-flex h-14 w-full items-center justify-center rounded-lg border border-navy bg-white text-base font-medium text-navy transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal";
  return (
    <Card className="flex w-full max-w-[640px] flex-col gap-6 p-8">
      <p className="text-sm font-medium text-teal">완료 보고</p>
      <div>
        <h1 className="text-[26px] leading-snug font-bold">
          {many && pay
            ? `수행자가 ${pay.stageNo}단계(${pay.label}) 작업을 마쳤다고 알렸습니다`
            : "수행자가 작업을 마쳤다고 알렸습니다"}
        </h1>
        <p className="mt-2 text-muted">매니저가 과업 항목 {count}개를 먼저 점검했습니다.</p>
      </div>

      <div className="rounded-lg bg-surface p-5">
        <KV
          rows={[
            ["프로젝트", work.title],
            ["수행자", work.contract.partnerLabel],
            ["이번에 승인할 금액", money(work.payment?.amount ?? work.contract.amount)],
            [
              "확인 기한",
              work.payment?.dueDate
                ? `${fullDay(work.payment.dueDate)}까지 (요청한 날부터 ${work.contract.checkDays}일)`
                : `요청한 날부터 ${work.contract.checkDays}일`,
            ],
          ]}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link href={`/client/payment?p=${work.id}`} className={same}>
          바로 지급 승인
        </Link>
        <Link href={`/client/review?p=${work.id}`} className={same}>
          점검 결과 보기
        </Link>
      </div>
    </Card>
  );
}

export default function ReportPage({ searchParams }: Props) {
  return (
    <CardStage>
      <Suspense fallback={<p className="text-sm text-muted">불러오는 중…</p>}>
        <Report searchParams={searchParams} />
      </Suspense>
    </CardStage>
  );
}
