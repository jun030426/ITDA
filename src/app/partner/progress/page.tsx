import type { Metadata } from "next";
import { Bar, Btn, Card, CardTitle, Chip, Example, KV, PageBody, PageTitle, TaskList } from "@/components/ui";
import { project, taskItems } from "@/lib/sample";

export const metadata: Metadata = { title: "진행·확인 요청" };

type State = "working" | "checking" | "done";

/** 수행자가 보는 항목 상태(예시): 앞의 다섯 항목은 점검이 끝났고, 여섯째는 점검 중이다 */
function stateOf(no: number): State {
  if (no <= 5) return "done";
  if (no === 6) return "checking";
  return "working";
}

// 할 일이 있는 것부터 위에 둔다
const GROUPS: { state: State; title: string; hint: string }[] = [
  { state: "working", title: "작업 중", hint: "끝낸 항목은 확인을 요청하세요." },
  { state: "checking", title: "매니저 점검 중", hint: "점검이 끝나면 여기서 알 수 있습니다." },
  { state: "done", title: "매니저 점검 끝남", hint: "" },
];

/**
 * 수행자가 보는 진행 화면.
 * 눈이 가는 순서: ① 얼마나 왔는지(막대) → ② 지금 할 일이 있는 항목과 버튼 → ③ 나머지 항목.
 * 버튼이 있는 항목을 맨 위로 올려, 번호 순서대로 내려가며 찾지 않아도 되게 했다.
 */
export default function PartnerProgressPage() {
  const done = taskItems.filter((t) => stateOf(t.no) === "done").length;
  return (
    <PageBody>
      <PageTitle
        title="진행·확인 요청"
        sub={`${project.name} · 항목을 끝낼 때마다 매니저에게 확인을 요청합니다.`}
        right={<Example />}
      />

      <div className="flex flex-col items-start gap-6 lg:flex-row">
        <Card className="flex w-full min-w-0 flex-1 flex-col gap-6">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle>과업 항목</CardTitle>
              <p className="text-sm text-muted">
                점검 끝남 <span className="font-bold text-navy">{done}</span> / {taskItems.length}
              </p>
            </div>
            <Bar ratio={done / taskItems.length} />
          </div>

          {GROUPS.map((g) => {
            const items = taskItems.filter((t) => stateOf(t.no) === g.state);
            if (items.length === 0) return null;
            const todo = g.state === "working";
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
                    sub: t.how,
                    right: todo ? (
                      <Btn size="sm">확인 요청 보내기</Btn>
                    ) : (
                      <Chip kind={g.state === "done" ? "ok" : "teal"}>{g.title}</Chip>
                    ),
                  }))}
                />
              </section>
            );
          })}
        </Card>

        <div className="flex w-full flex-col gap-4 lg:sticky lg:top-20 lg:w-[320px] lg:shrink-0">
          <Card className="flex flex-col gap-4">
            <div>
              <p className="text-[13px] text-muted">계약 금액</p>
              <p className="text-[28px] leading-tight font-bold tracking-[-0.03em]">{project.amount}</p>
            </div>
            <KV
              rows={[
                ["의뢰자", project.client],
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
