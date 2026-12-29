import type { Metadata } from "next";
import { Btn, Card, CardTitle, Chip, Example, KV, PageBody, PageTitle } from "@/components/ui";
import { checkCount, passCount, project, taskItems, terms } from "@/lib/sample";
import { Decision } from "./decision";

export const metadata: Metadata = { title: "지급 결정" };

export default function PaymentPage() {
  const needCheck = taskItems.filter((t) => t.result === "check");
  return (
    <PageBody>
      <PageTitle
        title="지급 결정"
        sub={`${project.name} · 수행자 ${project.partner}`}
        right={<Example />}
      />

      <div className="flex flex-col items-start gap-6 lg:flex-row">
        <Card className="flex w-full min-w-0 flex-1 flex-col gap-5">
          <CardTitle>점검 결과 요약</CardTitle>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-ok-soft p-4">
              <p className="text-[13px] text-ok">확인됨</p>
              <p className="text-2xl font-bold text-ok">{passCount}개</p>
            </div>
            <div className="rounded-lg bg-warn-soft p-4">
              <p className="text-[13px] text-warn">확인 필요</p>
              <p className="text-2xl font-bold text-warn">{checkCount}개</p>
            </div>
          </div>

          {needCheck.length > 0 ? (
            <ul className="flex flex-col gap-2.5">
              {needCheck.map((t) => (
                <li key={t.no} className="rounded-lg border border-line p-4">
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

          <Btn href="/client/review" kind="ghost" size="sm" className="self-start">
            점검 결과 다시 보기
          </Btn>

          <hr className="border-line" />

          <KV rows={[["이번에 지급할 금액", project.amount]]} />
          <Decision />
        </Card>

        <div className="flex w-full flex-col gap-4 lg:w-[320px] lg:shrink-0">
          <Card className="flex flex-col gap-3">
            <CardTitle>확인 기한</CardTitle>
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
            </ul>
          </Card>
        </div>
      </div>
    </PageBody>
  );
}
