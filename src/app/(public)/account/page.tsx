import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Card, CardTitle, KV, PageBody, PageTitle } from "@/components/ui";
import { getViewer } from "@/lib/auth";
import { getMyProfile } from "@/lib/projects";
import { ROLE_NAME } from "@/lib/roles";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "내 정보" };

async function Account() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/account");
  const profile = await getMyProfile(viewer.id);
  if (!profile) {
    return <Card className="text-sm text-danger">내 정보를 불러오지 못했습니다. 잠시 뒤에 다시 열어 주세요.</Card>;
  }
  return (
    <div className="flex flex-col items-start gap-6 lg:flex-row">
      <Card className="w-full min-w-0 flex-1 p-8">
        <ProfileForm profile={profile} role={viewer.role} />
      </Card>
      <div className="flex w-full flex-col gap-4 lg:w-[320px] lg:shrink-0">
        <Card className="flex flex-col gap-3">
          <CardTitle>계정</CardTitle>
          <KV
            rows={[
              ["이메일", profile.email],
              ["권한", ROLE_NAME[viewer.role]],
            ]}
          />
          <p className="text-[13px] text-muted">이메일과 권한은 여기서 바꿀 수 없습니다.</p>
        </Card>
        <Card tone="teal" className="flex flex-col gap-2 text-sm">
          <p className="font-bold text-teal">이 정보는 누가 보나요</p>
          <ul className="flex list-disc flex-col gap-1 pl-5">
            <li>이름, 연락처, 소속은 ITDA 매니저만 봅니다. 연락드릴 때 씁니다.</li>
            {viewer.role === "partner" ? (
              <li>소개와 기술은 지원서에 함께 붙어, 매니저와 추천받은 의뢰자가 봅니다.</li>
            ) : null}
            <li>누구나 보는 공고 화면에는 가린 이름만 나갑니다.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <PageBody>
      <PageTitle title="내 정보" sub="매니저가 연락드릴 때 쓰는 정보입니다." />
      <Suspense fallback={<p className="text-sm text-muted">불러오는 중…</p>}>
        <Account />
      </Suspense>
    </PageBody>
  );
}
