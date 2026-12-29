import type { Metadata } from "next";
import { Btn, Card, CardTitle, PageBody, PageTitle, Table } from "@/components/ui";
import { terms } from "@/lib/sample";

export const metadata: Metadata = { title: "이용방법" };

const ROWS: [string, string, string, string][] = [
  [
    "상담과 등록",
    "만들고 싶은 것과 연락처를 남기고 매니저와 상담한다",
    "상담한 내용으로 프로젝트를 등록하고 과업 항목으로 정리한다",
    "프로젝트 찾기에서 공고를 본다",
  ],
  [
    "지원과 추천",
    "매니저가 추천한 2~4곳을 비교해서 고른다",
    "지원자 가운데 2~4곳을 추천한다",
    "과업 항목마다 답을 적어 지원한다",
  ],
  [
    "계약",
    "과업 항목마다 확인 방법을 정하고 계약한다",
    "확인 방법이 개발을 몰라도 할 수 있는지 살핀다",
    "확인 방법에 동의하고 계약한다",
  ],
  [
    "진행",
    "진행 상황을 본다",
    "수행자가 확인을 요청한 항목을 먼저 점검한다",
    "항목을 끝낼 때마다 확인을 요청한다",
  ],
  [
    "확인과 지급",
    "점검 결과를 보고 지급을 승인하거나 수정을 요청한다",
    "점검 결과를 정리해 완료 보고를 보낸다",
    "지급을 받고, 마지막 지급 뒤 소스코드와 계정을 넘긴다",
  ],
];

export default function HowItWorksPage() {
  return (
    <PageBody>
      <PageTitle
        title="이용방법"
        sub="의뢰자, 매니저, 수행자가 단계마다 하는 일입니다."
      />

      <Card className="p-0">
        <Table
          head={["단계", "의뢰자", "매니저", "수행자"]}
          widths={["w-[110px]"]}
          rows={ROWS.map(([step, c, m, p], i) => [
            <span key="s" className="font-bold">
              {i + 1}. {step}
            </span>,
            c,
            m,
            p,
          ])}
        />
      </Card>

      <div className="grid gap-5 md:grid-cols-2">
        <Card className="flex flex-col gap-3">
          <CardTitle>비용</CardTitle>
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-muted">
            <li>{terms.fee}</li>
            <li>{terms.vat}</li>
            <li>대금은 단계별로 나누어 지급합니다. 단계 수와 비율은 아직 정하지 않았습니다.</li>
          </ul>
        </Card>
        <Card className="flex flex-col gap-3">
          <CardTitle>확인과 인도</CardTitle>
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-muted">
            <li>{terms.checkDays}</li>
            <li>{terms.delay}</li>
            <li>{terms.handover}</li>
          </ul>
        </Card>
      </div>

      <div className="flex flex-wrap gap-3">
        <Btn href="/consult">상담 신청하기</Btn>
        <Btn href="/projects" kind="ghost">
          프로젝트 찾기
        </Btn>
      </div>
    </PageBody>
  );
}
