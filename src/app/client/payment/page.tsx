import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Btn, Card, CardTitle, Chip, PageBody, PageTitle, StatusIcon } from "@/components/ui";
import { fullDay, money } from "@/lib/format";
import { withVat } from "@/components/deal-parts";
import { terms } from "@/lib/sample";
import { loadClientWork } from "../load";
import { Decision } from "./decision";

export const metadata: Metadata = { title: "지급 결정" };

type Props = { searchParams: Promise<{ p?: string }> };

async function Payment({ searchParams }: Props) {
  const { p } = await searchParams;
  const work = await loadClientWork(p);
  if (!work.contract) redirect("/client/projects");
  // 완료 보고가 오기 전에는 결정할 것이 없다
  if (work.status !== "reported" && work.status !== "done") redirect(`/client/progress?p=${work.id}`);

  const pay = work.payment;
  const many = work.payments.length > 1;
  // 단계를 나눴으면 이번에 보고받은 단계의 항목만 센다
  const scope = many && pay && work.status === "reported" ? work.tasks.filter((t) => t.stageNo === pay.stageNo) : work.tasks;
  const needCheck = scope.filter((t) => t.result === "check");
  const passCount = scope.length - needCheck.length;
  const amount = money(work.status === "done" ? work.contract.amount : (pay?.amount ?? work.contract.amount));

  return (
    <PageBody>
      <PageTitle
        title="지급 결정"
        sub={`${work.title} · 수행자 ${work.contract.partnerLabel}${
          many && pay && work.status === "reported" ? ` · ${pay.stageNo}단계 ${pay.label}` : ""
        }`}
        right={work.status === "done" ? <Chip kind="ok">승인함</Chip> : <Chip kind="warn">결정할 차례</Chip>}
      />

      <div className="flex flex-col items-start gap-6 lg:flex-row">
        <Card className="flex w-full min-w-0 flex-1 flex-col gap-5">
          <CardTitle>점검 결과 요약</CardTitle>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-3 rounded-lg bg-ok-soft p-4">
              <StatusIcon result="pass" size={32} />
              <div>
                <p className="text-[13px] text-ok">확인됨</p>
                <p className="text-2xl leading-tight font-bold text-ok">{passCount}개</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-warn-soft p-4">
              <StatusIcon result="check" size={32} />
              <div>
                <p className="text-[13px] text-warn">확인 필요</p>
                <p className="text-2xl leading-tight font-bold text-warn">{needCheck.length}개</p>
              </div>
            </div>
          </div>

          {needCheck.length > 0 ? (
            <ul className="flex flex-col gap-2.5">
              {needCheck.map((t) => (
                <li key={t.id} className="rounded-lg border border-line p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">
                      {t.no}. {t.name}
                    </p>
                    <Chip kind="warn">확인 필요</Chip>
                  </div>
                  <p className="mt-1 text-sm text-muted">{t.note}</p>
                </li>
              ))}
            </ul>
          ) : null}

          <Btn href={`/client/review?p=${work.id}`} kind="ghost" size="sm" className="self-start">
            점검 결과 다시 보기
          </Btn>

          <hr className="border-line" />

          {/* 결정에 필요한 숫자를 버튼 바로 위에, 화면에서 가장 크게 둔다 */}
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[13px] text-muted">
                {work.status === "done" ? "승인한 금액" : "이번에 승인할 금액"}
              </p>
              <p className="text-[34px] leading-tight font-bold tracking-[-0.03em]">{amount}</p>
            </div>
            <p className="pb-1.5 text-right text-[13px] text-muted">
              {terms.vat}
              <br />
              부가세를 더하면{" "}
              {withVat(
                work.status === "done" ? work.contract.amount : (pay?.amount ?? work.contract.amount),
                work.contract.vatPercent,
              )}
            </p>
          </div>

          {work.status === "done" ? (
            <div role="status" className="flex flex-col gap-3 rounded-lg bg-teal-soft p-5">
              <p className="text-lg font-bold text-teal">
                {pay?.decidedAt ? `${fullDay(pay.decidedAt)}에 ` : ""}지급을 승인했습니다
              </p>
              <p className="text-sm">
                {work.handover
                  ? "수행자가 소스코드와 계정을 넘겼다고 알렸습니다. 진행 화면에서 확인해 주세요."
                  : "수행자가 소스코드와 계정을 넘기면 알림을 드리고, 진행 화면에서 확인합니다."}
              </p>
              <p className="text-[13px] text-muted">
                승인한 기록만 남았습니다. 이 사이트에서 실제 돈이 오가지는 않습니다.
              </p>
              <Btn href={`/client/progress?p=${work.id}`} size="sm" className="self-start">
                진행 화면으로
              </Btn>
            </div>
          ) : (
            <Decision
              projectId={work.id}
              canRevise={needCheck.length > 0}
              approveNote={
                many && pay && pay.stageNo < work.payments.length
                  ? "이 단계의 지급을 승인합니다. 다음 단계의 작업이 이어집니다."
                  : terms.handover
              }
              reviseNote={
                needCheck.length > 0
                  ? "확인이 필요한 항목을 고쳐 달라고 수행자에게 요청합니다."
                  : "확인이 필요한 항목이 없어 수정 요청을 보낼 수 없습니다. 고칠 곳이 보이면 매니저에게 알려 주세요."
              }
            />
          )}
        </Card>

        <div className="flex w-full flex-col gap-4 lg:w-[320px] lg:shrink-0">
          <Card className="flex flex-col gap-3">
            <CardTitle>확인 기한</CardTitle>
            {pay?.dueDate && work.status === "reported" ? (
              <p className="text-lg font-bold">{fullDay(pay.dueDate)}까지</p>
            ) : null}
            <p className="text-sm text-muted">{terms.checkDays}</p>
            <div className="flex flex-col gap-1.5 rounded-lg bg-surface p-4 text-sm">
              <div className="flex items-center gap-2">
                <p className="font-medium">기한 안에 드리는 연락</p>
                <Chip kind="line">정하는 중</Chip>
              </div>
              <p className="text-muted">요청한 날, 5일째, 9일째에 연락드리는 것으로 생각하고 있습니다.</p>
            </div>
          </Card>
          <Card tone="teal" className="flex flex-col gap-2 text-sm">
            <p className="font-bold text-teal">알아 두기</p>
            <ul className="flex list-disc flex-col gap-1 pl-5">
              <li>{terms.handover}</li>
              <li>{terms.delay}</li>
              <li>지금은 승인한 기록만 남습니다. 이 사이트에서 실제 돈이 오가지는 않습니다.</li>
            </ul>
          </Card>
        </div>
      </div>
    </PageBody>
  );
}

export default function PaymentPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <PageBody>
          <PageTitle title="지급 결정" sub="불러오는 중입니다." />
        </PageBody>
      }
    >
      <Payment searchParams={searchParams} />
    </Suspense>
  );
}
