import type { Metadata } from "next";
import { Btn, Card, CardTitle, Chip, Example, Field, INPUT_CLS, KV, PageBody, PageTitle, TextArea } from "@/components/ui";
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
                항목마다 적힌 확인 방법대로 보여 줄 수 있는지 답해 주세요. 처음에는 모두 &ldquo;이대로 가능&rdquo;으로 되어 있습니다.
              </p>
            </div>
            {/* 항목 한 줄에 답 두 가지. 바꾸고 싶다고 고른 항목에서만 이유를 적는 칸이 열린다 */}
            <ul className="flex flex-col divide-y divide-line">
              {taskItems.map((t) => (
                <li key={t.no} className="group flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface text-[13px] font-bold text-muted">
                        {t.no}
                      </span>
                      <div className="min-w-0 pt-0.5">
                        <p className="font-medium">{t.name}</p>
                        <p className="mt-0.5 text-[13px] text-muted">
                          <span className="font-bold text-teal">확인 방법</span> {t.how}
                        </p>
                      </div>
                    </div>
                    <fieldset className="flex shrink-0 gap-2 pl-10 text-sm md:pl-0">
                      <legend className="sr-only">{t.name} 확인 방법에 대한 답</legend>
                      <label className="flex h-10 cursor-pointer items-center gap-2 rounded-md border border-line px-3 font-medium has-checked:border-teal has-checked:bg-teal-soft has-checked:text-teal">
                        <input type="radio" name={`answer-${t.no}`} value="ok" defaultChecked className="accent-teal" />
                        이대로 가능
                      </label>
                      <label className="flex h-10 cursor-pointer items-center gap-2 rounded-md border border-line px-3 font-medium has-checked:border-warn has-checked:bg-warn-soft has-checked:text-warn">
                        <input type="radio" name={`answer-${t.no}`} value="change" className="answer-change accent-warn" />
                        바꾸고 싶음
                      </label>
                    </fieldset>
                  </div>
                  {/* 칸이 카드 밖으로 나가지 않도록 여백은 바깥 틀에 준다 */}
                  <div className="hidden pl-10 group-has-[.answer-change:checked]:block">
                    <input
                      aria-label={`${t.name}의 확인 방법을 어떻게 바꾸고 싶은지`}
                      name={`memo-${t.no}`}
                      placeholder="어떻게 바꾸고 싶은지와 이유를 적어 주세요"
                      className={INPUT_CLS}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="flex w-full flex-col gap-4 lg:sticky lg:top-20 lg:w-[320px] lg:shrink-0">
          {/* 견적을 적을 때 기준이 되는 숫자와 보내기 버튼을 한 카드에 둔다 */}
          <Card className="flex flex-col gap-4">
            <div>
              <p className="text-[13px] text-muted">공고의 예상 금액 (부가세 별도)</p>
              <p className="text-[28px] leading-tight font-bold tracking-[-0.03em]">{project.amount}</p>
            </div>
            <KV
              rows={[
                ["프로젝트", project.name],
                ["예상 기간", project.period],
                ["과업 항목", `${taskItems.length}개`],
              ]}
            />
            <Btn href="/partner/progress" className="w-full">
              지원서 보내기
            </Btn>
            <p className="text-[13px] text-muted">
              예시 화면이라 지원서는 실제로 보내지지 않습니다.
            </p>
          </Card>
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
        </div>
      </div>
    </PageBody>
  );
}
