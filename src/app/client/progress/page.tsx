import type { Metadata } from "next";
import { Bar, Btn, Card, CardTitle, Chip, Example, NextStep, PageBody, PageTitle, TaskList } from "@/components/ui";
import { project, taskItems } from "@/lib/sample";

export const metadata: Metadata = { title: "프로젝트 진행" };

const PAY_STAGES = [
  { name: "1단계", state: "지급함" },
  { name: "2단계", state: "지급함" },
  { name: "마지막 단계", state: "확인 기다리는 중" },
];

/**
 * 의뢰자가 보는 진행 화면.
 * 눈이 가는 순서: ① 다음 할 일과 버튼(맨 위) → ② 항목 진행 → ③ 단계별 지급에서 지금 단계.
 */
export default function ProgressPage() {
  const total = taskItems.length;
  return (
    <PageBody>
      <PageTitle
        title="프로젝트 진행"
        sub={`${project.name} · 수행자 ${project.partner}`}
        right={<Example />}
      />

      <NextStep
        title="완료 보고가 도착했습니다"
        body="확인하고 지급을 결정해 주세요."
        action={<Btn href="/client/report">완료 보고 열기</Btn>}
      />

      <div className="flex flex-col items-start gap-6 lg:flex-row">
        <Card className="flex w-full min-w-0 flex-1 flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle>과업 항목</CardTitle>
            <p className="text-sm text-muted">
              매니저 점검 <span className="font-bold text-navy">{total}</span> / {total}
            </p>
          </div>
          <Bar ratio={1} />
          <TaskList
            items={taskItems.map((t) => ({
              no: t.no,
              name: t.name,
              right: <Chip kind="teal">매니저 점검 끝남</Chip>,
            }))}
          />
        </Card>

        <Card className="flex w-full flex-col gap-4 lg:sticky lg:top-20 lg:w-[320px] lg:shrink-0">
          <div>
            <CardTitle>단계별 지급</CardTitle>
            <p className="mt-1 text-[13px] text-muted">
              단계 수와 비율은 아직 정하지 않았습니다. 여기서는 3단계로 보여 줍니다.
            </p>
          </div>
          <ol className="flex flex-col gap-2.5">
            {PAY_STAGES.map((s) => {
              const paid = s.state === "지급함";
              return (
                <li
                  key={s.name}
                  aria-current={paid ? undefined : "step"}
                  className={`flex items-center justify-between gap-3 rounded-lg px-4 py-3 text-sm ${
                    paid ? "border border-line text-muted" : "border border-warn/40 bg-warn-soft font-bold"
                  }`}
                >
                  <span>{s.name}</span>
                  <Chip kind={paid ? "ok" : "warn"}>{s.state}</Chip>
                </li>
              );
            })}
          </ol>
        </Card>
      </div>
    </PageBody>
  );
}
