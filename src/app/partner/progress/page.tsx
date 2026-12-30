import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActionButton } from "@/components/action-button";
import { DueCard, HandoverList, StagePayments, afterFee } from "@/components/deal-parts";
import { HandoverForm } from "@/components/handover-form";
import { Timeline } from "@/components/timeline";
import { Bar, Btn, Card, CardTitle, Chip, KV, PageBody, PageTitle, TaskList } from "@/components/ui";
import { getViewer } from "@/lib/auth";
import { days, fullDay, money, monthDay } from "@/lib/format";
import { requestCheck } from "@/lib/project-actions";
import {
  getPartnerWorks,
  getWork,
  type ApplicationStatus,
  type TaskState,
  type Work,
  type WorkTask,
} from "@/lib/projects";
import { terms } from "@/lib/sample";

/** 아직 완료 보고를 보내지 않은 단계의 항목만 확인을 요청할 수 있다 */
function canAsk(w: Work, t: WorkTask) {
  return (
    (w.status === "in_progress" || w.status === "reported") &&
    t.state === "working" &&
    w.payments.find((p) => p.stageNo === t.stageNo)?.status === "waiting"
  );
}

export const metadata: Metadata = { title: "내 지원과 진행" };

type Props = { searchParams: Promise<{ p?: string; sent?: string }> };

/* ---------- 목록: 내가 지원한 프로젝트 ---------- */

const APPLIED: Record<ApplicationStatus, { chip: string; kind: "neutral" | "teal" | "ok"; text: string }> = {
  submitted: { chip: "매니저 검토 중", kind: "teal", text: "매니저가 지원서를 읽고 있습니다." },
  recommended: {
    chip: "의뢰자에게 추천됨",
    kind: "teal",
    text: "매니저가 의뢰자에게 추천했습니다. 의뢰자가 계약할 곳을 고르고 있습니다.",
  },
  not_recommended: { chip: "추천되지 않음", kind: "neutral", text: "이번에는 추천되지 않았습니다." },
  selected: { chip: "계약함", kind: "ok", text: "의뢰자가 계약했습니다." },
  not_selected: { chip: "선택되지 않음", kind: "neutral", text: "의뢰자가 다른 곳과 계약했습니다." },
};

/** 계약한 프로젝트에서 수행자가 지금 볼 한 줄 */
function contractLine(w: Work) {
  const working = w.tasks.filter((t) => t.state === "working").length;
  if (w.status === "done") {
    if (!w.handover) return "의뢰자가 지급을 모두 승인했습니다. 소스코드와 계정을 넘기고 넘긴 것을 적어 주세요.";
    return w.handover.receivedAt
      ? "의뢰자가 소스코드와 계정을 받았다고 확인했습니다. 끝난 프로젝트입니다."
      : "넘긴 것을 적었습니다. 의뢰자가 받았는지 확인하고 있습니다.";
  }
  if (working > 0) return `작업 중인 항목 ${working}개. 끝낸 항목은 확인을 요청하세요.`;
  if (w.status === "reported") return "매니저가 완료 보고를 보냈습니다. 의뢰자가 지급을 결정하고 있습니다.";
  return "모든 항목의 확인을 요청했습니다. 매니저가 점검하고 있습니다.";
}

async function MyList({ partnerId, sent }: { partnerId: string; sent: boolean }) {
  const works = await getPartnerWorks(partnerId);
  return (
    <PageBody>
      <PageTitle title="내 지원과 진행" sub="지원한 프로젝트가 어디까지 왔는지 봅니다." />
      {sent ? (
        <p role="status" className="rounded-lg bg-ok-soft px-4 py-3 text-sm font-medium text-ok">
          지원서를 보냈습니다. 매니저가 읽고 의뢰자에게 추천할 곳을 고릅니다.
        </p>
      ) : null}
      {works === null ? (
        <Card className="text-sm text-danger">불러오지 못했습니다. 잠시 뒤에 다시 열어 주세요.</Card>
      ) : works.length === 0 ? (
        <Card className="flex flex-col items-start gap-4">
          <div>
            <p className="text-lg font-bold">아직 지원한 프로젝트가 없습니다</p>
            <p className="mt-1 text-sm text-muted">모집 중인 프로젝트를 보고 지원해 보세요.</p>
          </div>
          <Btn href="/projects">프로젝트 찾기</Btn>
        </Card>
      ) : (
        <ul className="flex flex-col gap-4">
          {works.map((w) => {
            const mine = w.applications.find((a) => a.partnerId === partnerId);
            if (!mine) return null;
            const s = APPLIED[mine.status];
            const active = mine.status === "selected" && w.contract !== null;
            const todo =
              active && (w.tasks.some((t) => canAsk(w, t)) || (w.status === "done" && w.handover === null));
            return (
              <li key={w.id}>
                <Card className={`flex flex-col gap-4 ${todo ? "border-teal/40" : ""}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Chip kind={todo ? "solid" : s.kind}>{todo ? "할 일 있음" : s.chip}</Chip>
                      <Chip kind="line">{w.category}</Chip>
                    </div>
                    <p className="text-[13px] text-faint">{monthDay(mine.createdAt)} 지원</p>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">{w.title}</h2>
                    <p className="mt-1 text-sm text-muted">
                      내 견적 {money(mine.amount)} · {days(mine.period)}
                      <span className="mx-2 text-line">|</span>
                      과업 항목 {w.tasks.length}개
                    </p>
                  </div>
                  <div
                    className={`flex flex-col items-start justify-between gap-3 rounded-lg p-4 sm:flex-row sm:items-center ${todo ? "bg-teal-soft" : "bg-surface"}`}
                  >
                    <p className="text-sm">{active ? contractLine(w) : s.text}</p>
                    {active ? (
                      <Btn href={`/partner/progress?p=${w.id}`} kind={todo ? "primary" : "ghost"} size="sm" className="shrink-0">
                        진행 화면 열기
                      </Btn>
                    ) : null}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </PageBody>
  );
}

/* ---------- 한 건: 진행과 확인 요청 ---------- */

// 할 일이 있는 것부터 위에 둔다
const GROUPS: { state: TaskState; title: string; hint: string }[] = [
  { state: "working", title: "작업 중", hint: "끝낸 항목은 확인을 요청하세요." },
  { state: "checking", title: "매니저 점검 중", hint: "점검이 끝나면 여기서 알 수 있습니다." },
  { state: "done", title: "매니저 점검 끝남", hint: "" },
];

/**
 * 수행자가 보는 진행 화면.
 * 눈이 가는 순서: ① 얼마나 왔는지(막대) → ② 지금 할 일이 있는 항목과 버튼 → ③ 나머지 항목.
 */
function Board({ work }: { work: Work }) {
  const done = work.tasks.filter((t) => t.state === "done").length;
  const many = work.payments.length > 1;
  const contract = work.contract;
  const stageName = (t: WorkTask) => `${t.stageNo}단계 ${work.stages.find((s) => s.no === t.stageNo)?.name ?? ""}`;
  return (
    <PageBody>
      <PageTitle
        title="진행·확인 요청"
        sub={`${work.title} · 항목을 끝낼 때마다 매니저에게 확인을 요청합니다.`}
        right={
          <Chip kind={work.status === "done" ? "ok" : "line"}>
            {work.status === "done" ? "지급 승인 끝남" : work.status === "reported" ? "의뢰자 확인 중" : "진행 중"}
          </Chip>
        }
      />

      <div className="flex flex-col items-start gap-6 lg:flex-row">
        <div className="flex w-full min-w-0 flex-1 flex-col gap-6">
        {work.status === "done" ? (
          <Card className={`flex flex-col gap-4 ${work.handover ? "" : "border-teal/40"}`}>
            <div>
              <CardTitle>소스코드와 계정 넘기기</CardTitle>
              <p className="mt-1 text-sm text-muted">
                의뢰자가 마지막 지급을 승인했습니다. 소스코드와 계정을 의뢰자에게 넘긴 뒤, 무엇을 어떻게 넘겼는지 적어 주세요.
                의뢰자가 받았다고 확인하면 끝납니다.
              </p>
            </div>
            {work.handover?.receivedAt ? (
              <HandoverList handover={work.handover} />
            ) : (
              <HandoverForm projectId={work.id} handover={work.handover} />
            )}
          </Card>
        ) : null}
        <Card className="flex w-full min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle>과업 항목</CardTitle>
              <p className="text-sm text-muted">
                점검 끝남 <span className="font-bold text-navy">{done}</span> / {work.tasks.length}
              </p>
            </div>
            <Bar ratio={work.tasks.length ? done / work.tasks.length : 0} />
          </div>

          {GROUPS.map((g) => {
            const items = work.tasks.filter((t) => t.state === g.state);
            if (items.length === 0) return null;
            const todo = g.state === "working" && items.some((t) => canAsk(work, t));
            return (
              <section
                key={g.state}
                className={`flex flex-col gap-3 ${todo ? "rounded-lg border border-teal/30 bg-teal-soft/50 p-4" : ""} ${g.state === "done" ? "text-muted" : ""}`}
              >
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <h3 className={`font-bold ${todo ? "text-teal" : "text-navy"}`}>
                    {g.title} {items.length}개
                  </h3>
                  {g.hint ? <p className="text-[13px] text-muted">{g.hint}</p> : null}
                </div>
                <TaskList
                  items={items.map((t) => ({
                    no: t.no,
                    name: t.name,
                    sub: (
                      <>
                        {t.how}
                        {many ? <span className="mt-0.5 block text-[13px] text-faint">{stageName(t)}</span> : null}
                        {g.state === "working" && t.result === "check" ? (
                          <span className="mt-1 block font-medium text-warn">
                            의뢰자가 수정을 요청했습니다. 매니저가 남긴 말: {t.note}
                          </span>
                        ) : g.state === "done" && t.result === "check" ? (
                          <span className="mt-1 block font-medium text-warn">매니저가 남긴 말: {t.note}</span>
                        ) : null}
                      </>
                    ),
                    right: canAsk(work, t) ? (
                      <ActionButton
                        action={requestCheck}
                        fields={{ task: t.id }}
                        pendingLabel="보내는 중"
                        size="sm"
                        block={false}
                      >
                        확인 요청 보내기
                      </ActionButton>
                    ) : g.state === "done" ? (
                      <Chip kind={t.result === "check" ? "warn" : "ok"}>
                        {t.result === "check" ? "확인 필요" : "확인됨"}
                      </Chip>
                    ) : (
                      <Chip kind="teal">{g.title}</Chip>
                    ),
                  }))}
                />
              </section>
            );
          })}
        </Card>
        <Suspense fallback={null}>
          <Timeline projectId={work.id} />
        </Suspense>
        </div>

        <div className="flex w-full flex-col gap-4 lg:sticky lg:top-20 lg:w-[320px] lg:shrink-0">
          <Card className="flex flex-col gap-4">
            <div>
              <p className="text-[13px] text-muted">계약 금액 (부가세 별도)</p>
              <p className="text-[28px] leading-tight font-bold tracking-[-0.03em]">
                {money(work.contract?.amount ?? work.amount)}
              </p>
            </div>
            <KV
              rows={[
                ["의뢰자", work.clientKind ? `${work.clientLabel} · ${work.clientKind}` : work.clientLabel],
                ["기간", days(work.contract?.period ?? work.period)],
                ["계약한 날", work.contract ? fullDay(work.contract.signedAt) : "-"],
                ...(contract
                  ? ([[`수수료 ${contract.feePercent}% 뺀 금액`, afterFee(contract.amount, contract.feePercent)]] as [
                      string,
                      string,
                    ][])
                  : []),
              ]}
            />
            <p className="text-[13px] text-muted">{terms.fee}</p>
          </Card>
          <Card className="flex flex-col gap-4">
            <CardTitle>지급</CardTitle>
            <StagePayments
              payments={work.payments}
              note="의뢰자가 승인한 기록입니다. 이 사이트에서 실제 돈이 오가지는 않습니다."
            />
          </Card>
          {contract ? (
            <DueCard contract={contract} extensions={work.extensions} finished={work.status === "done"} />
          ) : null}
          <Card tone="teal" className="flex flex-col gap-2 text-sm">
            <p className="font-bold text-teal">확인 요청을 보내면</p>
            <ul className="flex list-disc flex-col gap-1 pl-5">
              <li>매니저가 계약할 때 정한 확인 방법대로 먼저 점검합니다.</li>
              <li>
                {many
                  ? "한 단계의 항목 점검이 모두 끝나면 매니저가 의뢰자에게 그 단계의 완료 보고를 보냅니다."
                  : "모든 항목의 점검이 끝나면 매니저가 의뢰자에게 완료 보고를 보냅니다."}
              </li>
              <li>{terms.handover.replace("넘겨받습니다", "넘깁니다")}</li>
            </ul>
          </Card>
          <Link href="/partner/progress" className="text-sm font-medium text-muted hover:text-navy">
            ← 내 지원과 진행으로
          </Link>
        </div>
      </div>
    </PageBody>
  );
}

async function Progress({ searchParams }: Props) {
  const { p, sent } = await searchParams;
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/partner/progress");
  if (viewer.role !== "partner") redirect("/forbidden?need=partner");

  if (!p) return <MyList partnerId={viewer.id} sent={sent === "1"} />;

  const work = await getWork(p);
  // 내가 계약한 프로젝트만 진행 화면이 있다
  if (!work || work.contract?.partnerId !== viewer.id) redirect("/partner/progress");
  return <Board work={work} />;
}

export default function PartnerProgressPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <PageBody>
          <PageTitle title="내 지원과 진행" sub="불러오는 중입니다." />
        </PageBody>
      }
    >
      <Progress searchParams={searchParams} />
    </Suspense>
  );
}
