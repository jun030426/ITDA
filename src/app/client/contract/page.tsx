import type { Metadata } from "next";
import { Btn, Card, CardTitle, Example, KV, PageBody, PageTitle, Table } from "@/components/ui";
import { project, taskItems, terms } from "@/lib/sample";

export const metadata: Metadata = { title: "계약: 과업 항목과 확인 방법" };

export default function ContractPage() {
  return (
    <PageBody>
      <PageTitle
        title="계약: 과업 항목과 확인 방법"
        sub="항목마다 어떻게 확인할지 정합니다. 이 확인이 지급 기준이 됩니다."
        right={<Example />}
      />

      <div className="flex flex-col items-start gap-6 lg:flex-row">
        <Card className="flex w-full min-w-0 flex-1 flex-col gap-4">
          <div>
            <CardTitle>과업 항목 {taskItems.length}개</CardTitle>
            <p className="mt-1 text-sm text-muted">
              확인 방법은 개발을 몰라도 따라 할 수 있는 말로 적습니다.
            </p>
          </div>
          <Table
            head={["번호", "과업 항목", "확인 방법"]}
            widths={["w-[60px]", "w-[190px]"]}
            rows={taskItems.map((t) => [
              t.no,
              <span key="n" className="font-medium">
                {t.name}
              </span>,
              t.how,
            ])}
          />
        </Card>

        <div className="flex w-full flex-col gap-4 lg:w-[320px] lg:shrink-0">
          <Card className="flex flex-col gap-4">
            <CardTitle>계약 내용</CardTitle>
            <KV
              rows={[
                ["프로젝트", project.name],
                ["수행자", project.partner],
                ["계약 금액", project.amount],
                ["기간", project.period],
                ["확인 기한", "10일"],
              ]}
            />
          </Card>
          <Card tone="teal" className="flex flex-col gap-2 text-sm">
            <p className="font-bold text-teal">계약서에 적는 것</p>
            <ul className="flex list-disc flex-col gap-1 pl-5">
              <li>{terms.checkDays}</li>
              <li>{terms.delay}</li>
              <li>{terms.handover}</li>
              <li>{terms.vat}</li>
            </ul>
          </Card>
          <Btn href="/client/progress">이 내용으로 계약하기</Btn>
        </div>
      </div>
    </PageBody>
  );
}
