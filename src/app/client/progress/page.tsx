import type { Metadata } from "next";
import { Bar, Btn, Card, CardTitle, Chip, Example, PageBody, PageTitle, Table } from "@/components/ui";
import { project, taskItems } from "@/lib/sample";

export const metadata: Metadata = { title: "프로젝트 진행" };

const PAY_STAGES = [
  { name: "1단계", state: "지급함" },
  { name: "2단계", state: "지급함" },
  { name: "마지막 단계", state: "확인 기다리는 중" },
];

export default function ProgressPage() {
  const total = taskItems.length;
  return (
    <PageBody>
      <PageTitle
        title="프로젝트 진행"
        sub={`${project.name} · 수행자 ${project.partner}`}
        right={<Example />}
      />

      <div className="flex flex-col items-start justify-between gap-4 rounded-lg bg-teal-soft p-6 sm:flex-row sm:items-center">
        <div>
          <p className="font-bold text-teal">다음 할 일</p>
          <p className="mt-0.5">완료 보고가 도착했습니다. 확인하고 지급을 결정해 주세요.</p>
        </div>
        <Btn href="/client/report">완료 보고 열기</Btn>
      </div>

      <div className="flex flex-col items-start gap-6 lg:flex-row">
        <Card className="flex w-full min-w-0 flex-1 flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle>과업 항목</CardTitle>
            <p className="text-sm text-muted">
              매니저 점검 {total} / {total}
            </p>
          </div>
          <Bar ratio={1} />
          <Table
            head={["번호", "과업 항목", "상태"]}
            widths={["w-[60px]", "", "w-[150px]"]}
            rows={taskItems.map((t) => [
              t.no,
              <span key="n" className="font-medium">
                {t.name}
              </span>,
              <Chip key="s" kind="teal">
                매니저 점검 끝남
              </Chip>,
            ])}
          />
        </Card>

        <Card className="flex w-full flex-col gap-4 lg:w-[320px] lg:shrink-0">
          <div>
            <CardTitle>단계별 지급</CardTitle>
            <p className="mt-1 text-[13px] text-muted">
              단계 수와 비율은 아직 정하지 않았습니다. 여기서는 3단계로 보여 줍니다.
            </p>
          </div>
          <ul className="flex flex-col gap-2.5">
            {PAY_STAGES.map((s) => (
              <li
                key={s.name}
                className="flex items-center justify-between gap-3 rounded-lg border border-line px-4 py-3 text-sm"
              >
                <span className="font-medium">{s.name}</span>
                <Chip kind={s.state === "지급함" ? "ok" : "warn"}>{s.state}</Chip>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </PageBody>
  );
}
