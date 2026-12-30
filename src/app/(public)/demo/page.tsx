import type { Metadata } from "next";
import { ReviewCards } from "@/components/review-cards";
import { Example, PageBody, PageTitle } from "@/components/ui";
import { project, taskItems } from "@/lib/sample";

export const metadata: Metadata = { title: "점검 결과 화면 예시" };

/**
 * 의뢰자가 받는 점검 결과 화면의 예시. 로그인 없이 누구나 본다.
 * 실제 프로젝트의 점검 결과는 의뢰자 화면(/client/review)에서 같은 모양으로 나온다.
 */
export default function DemoPage() {
  return (
    <PageBody>
      <PageTitle
        title="점검 결과"
        sub={`${project.name} · 매니저가 항목마다 먼저 점검했습니다.`}
        right={<Example />}
      />
      <ReviewCards
        items={taskItems}
        amount={project.amount}
        actionHref="/consult"
        actionLabel="내 프로젝트도 상담 신청하기"
      />
    </PageBody>
  );
}
