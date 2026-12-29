import type { Metadata } from "next";
import { Example, PageBody, PageTitle } from "@/components/ui";
import { project, taskItems } from "@/lib/sample";
import { ReviewBoard } from "./review-board";

export const metadata: Metadata = { title: "항목별 점검" };

export default function ManagerReviewPage() {
  return (
    <PageBody>
      <PageTitle
        title="항목별 점검"
        sub={`${project.name} · 수행자 ${project.partner}가 확인을 요청한 항목을 먼저 점검합니다.`}
        right={<Example />}
      />
      <ReviewBoard items={taskItems} />
    </PageBody>
  );
}
