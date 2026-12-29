import type { Metadata } from "next";
import { Container, PageTitle } from "@/components/ui";
import { project, taskItems } from "@/lib/sample";
import { ReviewCards } from "./review-cards";

export const metadata: Metadata = { title: "점검 결과" };

export default function ReviewPage() {
  return (
    <Container className="flex max-w-[760px] flex-col gap-6 py-10 sm:py-12">
      <PageTitle
        title="점검 결과"
        sub={`${project.name} · 항목을 한 장씩 넘겨 봅니다.`}
      />
      <ReviewCards items={taskItems} />
    </Container>
  );
}
