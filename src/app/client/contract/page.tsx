import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActionButton } from "@/components/action-button";
import { withVat } from "@/components/deal-parts";
import { Btn, Card, CardTitle, Chip, KV, PageBody, PageTitle, TaskList } from "@/components/ui";
import { days, fullDay, isUuid, money } from "@/lib/format";
import { signContract } from "@/lib/project-actions";
import { terms } from "@/lib/sample";
import { loadClientWork } from "../load";

export const metadata: Metadata = { title: "계약: 과업 항목과 확인 방법" };

type Props = { searchParams: Promise<{ p?: string; a?: string }> };

/**
 * 계약 화면.
 * 눈이 가는 순서: ① 항목과 확인 방법(왼쪽) → ② 계약 금액(오른쪽, 가장 큰 글씨) → ③ 계약 버튼.
 * 오른쪽 카드는 스크롤해도 따라와서, 항목을 다 읽은 자리에서 바로 계약할 수 있다.
 */
async function Contract({ searchParams }: Props) {
  const { p, a } = await searchParams;
  const work = await loadClientWork(p);

  // 이미 계약했으면 계약한 내용을, 아니면 고른 지원자와의 계약 내용을 보여 준다
  const signed = work.contract;
  const chosen = signed
    ? work.applications.find((x) => x.id === signed.applicationId)
    : isUuid(a)
      ? work.applications.find((x) => x.id === a && x.status === "recommended")
      : undefined;
  if (!signed && (!chosen || work.status !== "recommended")) redirect(`/client/applicants?p=${work.id}`);

  const amount = signed?.amount ?? chosen?.amount ?? work.amount;
  const period = signed?.period ?? chosen?.period ?? work.period;
  const partner = signed?.partnerLabel ?? chosen?.partnerLabel ?? "-";
  const changes = (chosen?.answers ?? []).filter((x) => x.answer === "change");
  const many = work.stages.length > 1;
  // 계약 전에는 비율로 단계 금액을 미리 보여 준다. 마지막 단계가 나머지를 받는다(계약할 때 DB도 같은 방법으로 나눈다)
  let left = amount;
  const stagePays = signed
    ? work.payments.map((x) => ({ no: x.stageNo, name: x.label, amount: x.amount }))
    : work.stages.map((s, i) => {
        const part = i === work.stages.length - 1 ? left : Math.floor((amount * s.percent) / 100);
        left -= part;
        return { no: s.no, name: `${s.name} ${s.percent}%`, amount: part };
      });

  return (
    <PageBody>
      <PageTitle
        title="계약: 과업 항목과 확인 방법"
        sub="항목마다 어떻게 확인할지 정합니다. 이 확인이 지급 기준이 됩니다."
        right={signed ? <Chip kind="ok">{fullDay(signed.signedAt)} 계약</Chip> : <Chip kind="warn">계약 전</Chip>}
      />

      <div className="flex flex-col items-start gap-6 lg:flex-row">
        <div className="flex w-full min-w-0 flex-1 flex-col gap-6">
          {changes.length > 0 ? (
            <Card tone="gray" className="flex flex-col gap-2 text-sm">
              <p className="font-bold text-warn">이 수행자는 확인 방법을 바꾸자고 제안했습니다</p>
              <ul className="flex flex-col gap-1 text-muted">
                {changes.map((x) => (
                  <li key={x.no}>
                    <span className="font-medium text-navy">
                      {x.no}. {work.tasks.find((t) => t.no === x.no)?.name}
                    </span>{" "}
                    — {x.memo}
                  </li>
                ))}
              </ul>
              {signed ? null : (
                <p className="text-muted">
                  이 화면에서는 확인 방법을 고칠 수 없습니다. 제안을 받아들이려면 계약하기 전에 매니저에게 알려 주세요.
                </p>
              )}
            </Card>
          ) : null}

          <Card className="flex flex-col gap-5">
            <div>
              <CardTitle>과업 항목 {work.tasks.length}개</CardTitle>
              <p className="mt-1 text-sm text-muted">확인 방법은 개발을 몰라도 따라 할 수 있는 말로 적습니다.</p>
            </div>
            <TaskList
              items={work.tasks.map((t) => ({
                no: t.no,
                name: t.name,
                sub: (
                  <>
                    <span className="font-bold text-teal">확인 방법</span> {t.how}
                    {many ? (
                      <span className="mt-0.5 block text-[13px] text-faint">
                        {t.stageNo}단계 {work.stages.find((s) => s.no === t.stageNo)?.name}에서 확인
                      </span>
                    ) : null}
                  </>
                ),
              }))}
            />
          </Card>
        </div>

        <div className="flex w-full flex-col gap-4 lg:sticky lg:top-20 lg:w-[320px] lg:shrink-0">
          <Card className="flex flex-col gap-4">
            <div>
              <p className="text-[13px] text-muted">계약 금액 (부가세 별도)</p>
              <p className="text-[30px] leading-tight font-bold tracking-[-0.03em]">{money(amount)}</p>
            </div>
            <KV
              rows={[
                ["프로젝트", work.title],
                ["수행자", partner],
                ["기간", days(period)],
                ["납기", signed?.dueDate ? fullDay(signed.dueDate) : `계약한 날부터 ${days(period)}`],
                ["확인 기한", `${signed?.checkDays ?? 10}일`],
                [`부가세 ${signed?.vatPercent ?? 10}% 더한 금액`, withVat(amount, signed?.vatPercent ?? 10)],
              ]}
            />
            {many ? (
              <div className="flex flex-col gap-1.5 rounded-lg bg-surface p-4 text-sm">
                <p className="text-[13px] font-bold text-muted">단계별 지급 (부가세 별도)</p>
                {stagePays.map((x) => (
                  <div key={x.no} className="flex justify-between gap-3">
                    <span className="text-muted">
                      {x.no}단계 {x.name}
                    </span>
                    <span className="font-medium">{money(x.amount)}</span>
                  </div>
                ))}
                <p className="mt-1 text-[13px] text-muted">단계마다 그 단계의 항목을 확인한 뒤 지급을 승인합니다.</p>
              </div>
            ) : null}
            {signed ? (
              <Btn href={`/client/progress?p=${work.id}`} className="w-full">
                진행 상황 보기
              </Btn>
            ) : chosen ? (
              <>
                <ActionButton action={signContract} fields={{ a: chosen.id }} pendingLabel="계약하는 중">
                  이 내용으로 계약하기
                </ActionButton>
                <p className="text-[13px] text-muted">
                  계약하면 수행자가 작업을 시작하고, 다른 추천 지원자와는 계약할 수 없습니다.
                </p>
              </>
            ) : null}
          </Card>
          <Card tone="teal" className="flex flex-col gap-2 text-sm">
            <p className="font-bold text-teal">계약서에 적는 것</p>
            <ul className="flex list-disc flex-col gap-1 pl-5">
              <li>{terms.checkDays}</li>
              <li>{terms.delay}</li>
              <li>{terms.handover}</li>
              <li>{terms.vat}</li>
            </ul>
          </Card>
          <Link
            href={signed ? "/client/projects" : `/client/applicants?p=${work.id}`}
            className="text-sm font-medium text-muted hover:text-navy"
          >
            {signed ? "← 내 프로젝트로" : "← 추천 지원자 비교로"}
          </Link>
        </div>
      </div>
    </PageBody>
  );
}

export default function ContractPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <PageBody>
          <PageTitle title="계약: 과업 항목과 확인 방법" sub="불러오는 중입니다." />
        </PageBody>
      }
    >
      <Contract searchParams={searchParams} />
    </Suspense>
  );
}
