import type { Metadata } from "next";
import { Bar, Btn, Card, CardTitle, Chip, Example, KV, PageBody, PageTitle, Table } from "@/components/ui";
import { project, taskItems } from "@/lib/sample";

export const metadata: Metadata = { title: "진행·확인 요청" };

/** 수행자가 보는 항목 상태(예시): 앞의 다섯 항목은 점검이 끝났고, 여섯째는 점검 중이다 */
function stateOf(no: number) {
  if (no <= 5) return { label: "매니저 점검 끝남", kind: "ok" as const, action: null };
  if (no === 6) return { label: "매니저 점검 중", kind: "teal" as const, action: null };
  return { label: "작업 중", kind: "neutral" as const, action: "확인 요청 보내기" };
}

export default function PartnerProgressPage() {
  const done = taskItems.filter((t) => t.no <= 5).length;
  return (
    <PageBody>
      <PageTitle
        title="진행·확인 요청"
        sub={`${project.name} · 항목을 끝낼 때마다 매니저에게 확인을 요청합니다.`}
        right={<Example />}
      />

      <div className="flex flex-col items-start gap-6 lg:flex-row">
        <Card className="flex w-full min-w-0 flex-1 flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle>과업 항목</CardTitle>
            <p className="text-sm text-muted">
              점검 끝남 {done} / {taskItems.length}
            </p>
          </div>
          <Bar ratio={done / taskItems.length} />
          <Table
            head={["번호", "과업 항목과 확인 방법", "상태", "할 일"]}
            widths={["w-[60px]", "", "w-[140px]", "w-[150px]"]}
            rows={taskItems.map((t) => {
              const s = stateOf(t.no);
              return [
                t.no,
                <div key="n">
                  <p className="font-medium">{t.name}</p>
                  <p className="mt-0.5 text-[13px] text-muted">{t.how}</p>
                </div>,
                <Chip key="s" kind={s.kind}>
                  {s.label}
                </Chip>,
                s.action ? (
                  <Btn key="a" kind="outline" size="sm">
                    {s.action}
                  </Btn>
                ) : (
                  <span key="a" className="text-faint">
                    없음
                  </span>
                ),
              ];
            })}
          />
        </Card>

        <div className="flex w-full flex-col gap-4 lg:w-[320px] lg:shrink-0">
          <Card className="flex flex-col gap-4">
            <CardTitle>계약 내용</CardTitle>
            <KV
              rows={[
                ["의뢰자", project.client],
                ["계약 금액", project.amount],
                ["기간", project.period],
              ]}
            />
          </Card>
          <Card tone="teal" className="flex flex-col gap-2 text-sm">
            <p className="font-bold text-teal">확인 요청을 보내면</p>
            <ul className="flex list-disc flex-col gap-1 pl-5">
              <li>매니저가 계약할 때 정한 확인 방법대로 먼저 점검합니다.</li>
              <li>모든 항목의 점검이 끝나면 매니저가 의뢰자에게 완료 보고를 보냅니다.</li>
            </ul>
            <p className="text-[13px] text-muted">
              예시 화면이라 확인 요청은 실제로 보내지지 않습니다.
            </p>
          </Card>
        </div>
      </div>
    </PageBody>
  );
}
