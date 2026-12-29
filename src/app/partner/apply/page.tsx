import type { Metadata } from "next";
import { Btn, Card, CardTitle, Chip, Example, Field, PageBody, PageTitle, TextArea } from "@/components/ui";
import { project, taskItems, terms } from "@/lib/sample";

export const metadata: Metadata = { title: "지원하기" };

export default function ApplyPage() {
  return (
    <PageBody>
      <PageTitle
        title="지원하기"
        sub={`${project.name} · 과업 항목마다 답을 적습니다.`}
        right={<Example />}
      />

      <div className="flex flex-col items-start gap-6 lg:flex-row">
        <div className="flex w-full min-w-0 flex-1 flex-col gap-6">
          <Card className="flex flex-col gap-4">
            <CardTitle>견적</CardTitle>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="견적 금액 (부가세 별도)" name="amount" placeholder="예: 000만 원" />
              <Field label="예상 기간" name="period" placeholder="예: 00일" />
            </div>
            <TextArea
              label="비슷한 일을 해 본 경험"
              name="experience"
              rows={3}
              placeholder="어떤 것을 만들었는지 적어 주세요"
            />
          </Card>

          <Card className="flex flex-col gap-5">
            <div>
              <CardTitle>과업 항목별 답</CardTitle>
              <p className="mt-1 text-sm text-muted">
                항목마다 적힌 확인 방법대로 보여 줄 수 있는지 답해 주세요. 바꾸고 싶으면 이유를 적습니다.
              </p>
            </div>
            <ul className="flex flex-col gap-4">
              {taskItems.map((t) => (
                <li key={t.no} className="flex flex-col gap-3 rounded-lg border border-line p-4">
                  <div>
                    <p className="font-medium">
                      {t.no}. {t.name}
                    </p>
                    <p className="mt-0.5 text-[13px] text-muted">확인 방법: {t.how}</p>
                  </div>
                  <fieldset className="flex flex-wrap gap-2 text-sm">
                    <legend className="sr-only">{t.name} 확인 방법에 대한 답</legend>
                    <label className="flex cursor-pointer items-center gap-2 rounded-md border border-line px-3 py-2 has-checked:border-teal has-checked:bg-teal-soft">
                      <input type="radio" name={`answer-${t.no}`} value="ok" defaultChecked className="accent-teal" />
                      이 방법대로 보여 줄 수 있음
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 rounded-md border border-line px-3 py-2 has-checked:border-teal has-checked:bg-teal-soft">
                      <input type="radio" name={`answer-${t.no}`} value="change" className="accent-teal" />
                      확인 방법을 바꾸고 싶음
                    </label>
                  </fieldset>
                  <input
                    aria-label={`${t.name}에 덧붙일 말`}
                    name={`memo-${t.no}`}
                    placeholder="덧붙일 말 (선택)"
                    className="w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-sm placeholder:text-faint focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                  />
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="flex w-full flex-col gap-4 lg:sticky lg:top-24 lg:w-[320px] lg:shrink-0">
          <Card className="flex flex-col gap-3 text-sm">
            <CardTitle>알아 두기</CardTitle>
            <ul className="flex list-disc flex-col gap-1.5 pl-5 text-muted">
              <li>{terms.fee}</li>
              <li>{terms.vat}</li>
              <li>{terms.handover.replace("넘겨받습니다", "넘깁니다")}</li>
            </ul>
            <div className="flex flex-col gap-1.5 rounded-lg bg-surface p-4">
              <div className="flex items-center gap-2">
                <p className="font-medium">개인 수행자 세금</p>
                <Chip kind="line">정하는 중</Chip>
              </div>
              <p className="text-muted">개인은 3.3%를 떼고 지급하는 것으로 생각하고 있습니다.</p>
            </div>
          </Card>
          <Btn href="/partner/progress">지원서 보내기</Btn>
          <p className="text-[13px] text-muted">
            예시 화면이라 지원서는 실제로 보내지지 않습니다.
          </p>
        </div>
      </div>
    </PageBody>
  );
}
