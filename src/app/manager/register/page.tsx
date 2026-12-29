import type { Metadata } from "next";
import { Example, PageBody, PageTitle } from "@/components/ui";
import { taskItems } from "@/lib/sample";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "프로젝트 등록" };

export default function RegisterPage() {
  return (
    <PageBody>
      <PageTitle
        title="프로젝트 등록"
        sub="의뢰자와 상담한 내용으로 매니저가 프로젝트를 올립니다."
        right={<Example />}
      />
      <RegisterForm
        initialRows={taskItems.slice(0, 3).map((t) => ({ name: t.name, how: t.how }))}
      />
    </PageBody>
  );
}
