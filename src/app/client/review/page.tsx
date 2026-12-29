import type { Metadata } from "next";
import { Example, PageBody, PageTitle } from "@/components/ui";
import { project, taskItems } from "@/lib/sample";
import { ReviewCards } from "./review-cards";

export const metadata: Metadata = { title: "점검 결과" };

export default function ReviewPage() {
  return (
    <PageBody>
      <PageTitle
        title="점검 결과"
        sub={`${project.name} · 매니저가 항목마다 먼저 점검했습니다.`}
        right={<Example />}
      />
      <ReviewCards items={taskItems} amount={project.amount} />
    </PageBody>
  );
}
