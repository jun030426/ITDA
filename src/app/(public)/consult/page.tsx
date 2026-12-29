import type { Metadata } from "next";
import { Card, NumberedList, PageBody, PageTitle } from "@/components/ui";
import { ConsultForm } from "./consult-form";

export const metadata: Metadata = { title: "상담 신청" };

export default function ConsultPage() {
  return (
    <PageBody>
      <PageTitle
        title="상담 신청"
        sub="만들고 싶은 것을 알려 주시면 매니저가 연락드리고 프로젝트를 등록해 드립니다"
      />
      <div className="flex flex-col items-start gap-6 lg:flex-row">
        <ConsultForm />
        <Card tone="teal" className="flex w-full flex-col gap-4 lg:w-[320px] lg:shrink-0">
          <h2 className="font-bold text-teal">신청한 뒤에는</h2>
          <NumberedList
            items={[
              "매니저가 연락드립니다",
              "상담한 내용으로 매니저가 프로젝트를 등록합니다",
              "등록된 내용을 확인하시면 지원자를 모집합니다",
            ]}
          />
        </Card>
      </div>
    </PageBody>
  );
}
