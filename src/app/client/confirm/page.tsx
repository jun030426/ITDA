import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActionButton } from "@/components/action-button";
import { Card, CardTitle, Chip, KV, PageBody, PageTitle, TaskList } from "@/components/ui";
import { days, fullDay, money } from "@/lib/format";
import { confirmProject } from "@/lib/project-actions";
import { stageLine } from "@/lib/projects";
import { terms } from "@/lib/sample";
import { loadClientWork } from "../load";

export const metadata: Metadata = { title: "등록 내용 확인" };

type Props = { searchParams: Promise<{ p?: string }> };

/**
 * 매니저가 등록한 내용을 의뢰자가 확인하는 화면.
 * 눈이 가는 순서: ① 설명과 과업 항목(왼쪽) → ② 예상 금액(오른쪽, 가장 큰 글씨) → ③ 확인 버튼.
 */
async function Confirm({ searchParams }: Props) {
  const { p } = await searchParams;
  const work = await loadClientWork(p);
  if (work.status !== "pending_client") redirect("/client/projects");

  return (
    <PageBody>
      <PageTitle
        title="등록 내용 확인"
        sub="매니저가 상담한 내용으로 등록했습니다. 맞는지 확인해 주세요."
        right={<Chip kind="warn">확인 기다리는 중</Chip>}
      />

      <div className="flex flex-col items-start gap-6 lg:flex-row">
        <div className="flex w-full min-w-0 flex-1 flex-col gap-6">
          <Card className="flex flex-col gap-3">
            <CardTitle>{work.title}</CardTitle>
            <p className="whitespace-pre-line text-muted">{work.summary}</p>
            <div className="flex flex-wrap gap-1.5">
              <Chip kind="line">{work.category}</Chip>
              {work.tags.map((t) => (
                <Chip key={t}>{t}</Chip>
              ))}
            </div>
          </Card>

          <Card className="flex flex-col gap-4">
            <div>
              <CardTitle>과업 항목 {work.tasks.length}개와 확인 방법</CardTitle>
              <p className="mt-1 text-sm text-muted">
                만들 것을 항목으로 나눴습니다. 나중에 이 확인 방법대로 결과물을 확인하고 지급을 결정합니다.
              </p>
            </div>
            <TaskList
              items={work.tasks.map((t) => ({
                no: t.no,
                name: t.name,
                sub: (
                  <>
                    <span className="font-bold text-teal">확인 방법</span> {t.how}
                    {work.stages.length > 1 ? (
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
              <p className="text-[13px] text-muted">예상 금액 (부가세 별도)</p>
              <p className="text-[30px] leading-tight font-bold tracking-[-0.03em]">{money(work.amount)}</p>
            </div>
            <KV
              rows={[
                ["예상 기간", days(work.period)],
                ["예상 시작일", work.startDate ? fullDay(work.startDate) : "협의"],
                ["지원 마감일", work.deadline ? fullDay(work.deadline) : "-"],
                ["지급", work.stages.length > 1 ? stageLine(work.stages) : "한 번에 지급"],
              ]}
            />
            <ActionButton action={confirmProject} fields={{ p: work.id }} pendingLabel="확인하는 중">
              이 내용으로 모집 시작하기
            </ActionButton>
            <p className="text-[13px] text-muted">
              확인하면 프로젝트 찾기에 공개되고 수행자가 지원할 수 있습니다. 고칠 곳이 있으면 확인하기 전에 매니저에게 알려 주세요.
            </p>
          </Card>
          <Card tone="teal" className="flex flex-col gap-2 text-sm">
            <p className="font-bold text-teal">이다음에는</p>
            <ul className="flex list-disc flex-col gap-1 pl-5">
              <li>{terms.recommend}</li>
              <li>{terms.vat}</li>
            </ul>
          </Card>
          <Link href="/client/projects" className="text-sm font-medium text-muted hover:text-navy">
            ← 내 프로젝트로
          </Link>
        </div>
      </div>
    </PageBody>
  );
}

export default function ConfirmPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <PageBody>
          <PageTitle title="등록 내용 확인" sub="불러오는 중입니다." />
        </PageBody>
      }
    >
      <Confirm searchParams={searchParams} />
    </Suspense>
  );
}
