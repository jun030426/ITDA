import type { Metadata } from "next";
import { Btn, Card, Chip, Example, PageBody, PageTitle } from "@/components/ui";
import { applicants, project, terms } from "@/lib/sample";

export const metadata: Metadata = { title: "추천 지원자 비교" };

const ROWS: { label: string; get: (a: (typeof applicants)[number]) => string }[] = [
  { label: "형태", get: (a) => a.kind },
  { label: "견적 금액", get: (a) => a.amount },
  { label: "예상 기간", get: (a) => a.period },
  { label: "비슷한 경험", get: (a) => a.similar },
  { label: "과업 항목에 대한 답", get: (a) => a.answer },
];

export default function ApplicantsPage() {
  return (
    <PageBody>
      <PageTitle
        title="추천 지원자 비교"
        sub={`${project.name} · 매니저가 추천한 ${applicants.length}곳을 같은 기준으로 봅니다.`}
        right={<Example />}
      />

      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr>
              <th scope="col" className="w-[150px] border-b border-line bg-surface px-4 py-3 text-left text-[13px] font-bold text-muted">
                비교 기준
              </th>
              {applicants.map((a) => (
                <th key={a.name} scope="col" className="border-b border-line bg-surface px-4 py-3 text-left">
                  <span className="text-base font-bold">{a.name}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.label}>
                <th scope="row" className="border-b border-line px-4 py-3.5 text-left align-top text-[13px] font-medium text-muted">
                  {r.label}
                </th>
                {applicants.map((a) => (
                  <td key={a.name} className="border-b border-line px-4 py-3.5 align-top">
                    {r.get(a)}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row" className="px-4 py-4 text-left text-[13px] font-medium text-muted">
                고르기
              </th>
              {applicants.map((a) => (
                <td key={a.name} className="px-4 py-4">
                  <Btn href="/client/contract" kind="outline" size="sm">
                    {a.name}와 계약하기
                  </Btn>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </Card>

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
