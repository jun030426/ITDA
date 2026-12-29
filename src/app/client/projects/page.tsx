import type { Metadata } from "next";
import { Btn, Card, Chip, Example, PageBody, PageTitle, Steps } from "@/components/ui";
import { project } from "@/lib/sample";

export const metadata: Metadata = { title: "내 프로젝트" };

const STAGES = ["등록", "지원자 추천", "계약", "진행", "확인과 지급"];

export default function MyProjectsPage() {
  return (
    <PageBody>
      <PageTitle
        title="내 프로젝트"
        sub="지금 어디까지 왔는지, 다음에 할 일이 무엇인지 봅니다."
        right={
          <Btn href="/consult" kind="outline" size="sm">
            새 상담 신청
          </Btn>
        }
      />

      <Card className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Chip kind="warn">확인 기다리는 중</Chip>
            <Example />
          </div>
          <p className="text-sm text-muted">수행자 {project.partner}</p>
        </div>
        <h2 className="text-xl font-bold">{project.name}</h2>
        <Steps labels={STAGES} current={4} />
        <div className="flex flex-col items-start justify-between gap-4 rounded-lg bg-teal-soft p-5 sm:flex-row sm:items-center">
          <div>
            <p className="font-bold text-teal">다음 할 일</p>
            <p className="mt-0.5 text-sm">
              완료 보고가 도착했습니다. 확인하고 지급을 결정해 주세요.
            </p>
          </div>
          <Btn href="/client/report">완료 보고 열기</Btn>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Btn href="/client/applicants" kind="ghost" size="sm">
            추천 지원자 비교
          </Btn>
          <Btn href="/client/contract" kind="ghost" size="sm">
            계약 내용
          </Btn>
          <Btn href="/client/progress" kind="ghost" size="sm">
            진행 상황
          </Btn>
        </div>
      </Card>

      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Chip>등록 중</Chip>
          <Example />
        </div>
        <h2 className="text-xl font-bold">학원 수업 예약 사이트 만들기</h2>
        <Steps labels={STAGES} current={0} />
        <p className="text-sm text-muted">
          매니저가 프로젝트를 등록하는 중입니다. 등록이 끝나면 확인을 부탁드립니다.
        </p>
      </Card>
    </PageBody>
  );
}
