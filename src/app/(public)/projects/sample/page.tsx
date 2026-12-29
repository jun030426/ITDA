import type { Metadata } from "next";
import { Btn, Card, CardTitle, Chip, Example, PageBody, PageTitle, Table } from "@/components/ui";
import { project, taskItems, terms } from "@/lib/sample";

export const metadata: Metadata = { title: "공고 상세" };

export default function ProjectDetailPage() {
  return (
    <PageBody>
      <PageTitle
        title={project.name}
        sub="매니저가 의뢰자와 상담한 뒤 등록한 공고입니다."
        right={
          <div className="flex gap-2">
            <Chip kind="teal">모집 중</Chip>
            <Example />
          </div>
        }
      />

      <div className="flex flex-col items-start gap-6 lg:flex-row">
        <div className="flex w-full min-w-0 flex-1 flex-col gap-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              ["예상 금액", project.amount],
              ["예상 기간", project.period],
              ["예상 시작일", project.start],
            ].map(([k, v]) => (
              <Card key={k} className="flex flex-col gap-1">
                <p className="text-[13px] text-muted">{k}</p>
                <p className="text-xl font-bold">{v}</p>
              </Card>
            ))}
          </div>

          <Card className="flex flex-col gap-3">
            <CardTitle>프로젝트 설명</CardTitle>
            <p className="text-muted">{project.summary}</p>
          </Card>

          <Card className="flex flex-col gap-4">
            <div>
              <CardTitle>과업 항목과 확인 방법</CardTitle>
              <p className="mt-1 text-sm text-muted">
                의뢰자는 이 방법으로 결과물을 확인합니다. 계약할 때 함께 다시 봅니다.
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
        </div>

        <Card className="flex w-full flex-col gap-4 lg:sticky lg:top-24 lg:w-[320px] lg:shrink-0">
          <CardTitle>이 프로젝트에 지원하기</CardTitle>
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm text-muted">
            <li>과업 항목마다 답을 적어 지원합니다.</li>
            <li>{terms.fee}</li>
            <li>{terms.handover.replace("넘겨받습니다", "넘깁니다")}</li>
          </ul>
          <Btn href="/partner/apply">지원하기</Btn>
          <Btn href="/projects" kind="ghost">
            목록으로
          </Btn>
        </Card>
      </div>
    </PageBody>
  );
}
