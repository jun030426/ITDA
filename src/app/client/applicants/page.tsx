import type { Metadata } from "next";
import { Btn, Card, Chip, Example, PageBody, PageTitle, StatusIcon } from "@/components/ui";
import { applicants, project, terms } from "@/lib/sample";

export const metadata: Metadata = { title: "추천 지원자 비교" };

const LABEL = "text-[13px] text-muted";
// 지원자 카드의 줄. 넓은 화면에서는 옆 카드와 줄 높이를 맞춘다(subgrid)
const ROW = "flex flex-col gap-0.5 lg:border-t lg:border-line lg:py-3.5";

/**
 * 추천 지원자 비교.
 * 눈이 가는 순서: ① 지원자 이름 → ② 견적 금액(가장 큰 글씨) → ③ 기간 → ④ 과업 항목에 대한 답 → ⑤ 계약 버튼.
 * 세 곳을 같은 줄에 같은 순서로 두고, 어느 한 곳도 더 눈에 띄게 하지 않는다. 고르는 것은 의뢰자다.
 */
export default function ApplicantsPage() {
  return (
    <PageBody>
      <PageTitle
        title="추천 지원자 비교"
        sub={`${project.name} · 매니저가 추천한 ${applicants.length}곳을 같은 기준으로 봅니다.`}
        right={<Example />}
      />

      <ul className="grid gap-4 lg:grid-cols-3 lg:grid-rows-[repeat(6,auto)] lg:gap-x-4 lg:gap-y-0">
        {applicants.map((a) => (
          <li
            key={a.name}
            className="flex flex-col gap-4 rounded-xl border border-line bg-white p-6 text-navy lg:row-span-6 lg:grid lg:grid-rows-subgrid lg:gap-0"
          >
            <div className="flex items-center justify-between gap-2 lg:pb-4">
              <h2 className="text-xl font-bold">{a.name}</h2>
              <Chip kind="line">{a.kind}</Chip>
            </div>

            <div className={ROW}>
              <p className={LABEL}>견적 금액</p>
              <p className="text-[30px] leading-tight font-bold tracking-[-0.03em]">{a.amount}</p>
            </div>

            <div className={ROW}>
              <p className={LABEL}>예상 기간</p>
              <p className="text-lg font-bold">{a.period}</p>
            </div>

            <div className={ROW}>
              <p className={LABEL}>비슷한 경험</p>
              <p>{a.similar}</p>
            </div>

            <div className={ROW}>
              <p className={LABEL}>과업 항목에 대한 답</p>
              <p className="flex items-start gap-2">
                <span className="mt-0.5">
                  <StatusIcon result={a.allOk ? "pass" : "check"} size={20} />
                </span>
                <span>{a.answer}</span>
              </p>
            </div>

            <div className="lg:pt-2">
              <Btn href="/client/contract" kind="outline" className="w-full">
                {a.name}와 계약하기
              </Btn>
            </div>
          </li>
        ))}
      </ul>

      <Card tone="gray" className="flex flex-col gap-2 text-sm text-muted">
        <div className="flex items-center gap-2">
          <Chip kind="teal">알아 두기</Chip>
        </div>
        <ul className="flex list-disc flex-col gap-1 pl-5">
          <li>{terms.recommend}</li>
          <li>{terms.vat}</li>
          <li>{terms.fee}</li>
        </ul>
      </Card>
    </PageBody>
  );
}
