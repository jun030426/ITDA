import type { Metadata } from "next";
import { Suspense } from "react";
import { Btn, Card, CardStage } from "@/components/ui";
import { ROLE_NAME, isMemberRole, safeNext } from "@/lib/roles";

export const metadata: Metadata = { title: "볼 수 없는 화면" };

type Params = Promise<{ need?: string; home?: string }>;

async function Message({ searchParams }: { searchParams: Params }) {
  const { need, home } = await searchParams;
  const to = safeNext(home) ?? "/";
  return (
    <>
      <p className="text-muted">
        {isMemberRole(need)
          ? `이 화면은 ${ROLE_NAME[need]} 계정으로 볼 수 있습니다.`
          : "지금 계정으로는 볼 수 없는 화면입니다."}
      </p>
      <Btn href={to}>내 화면으로 가기</Btn>
    </>
  );
}

/** 로그인은 했지만 권한이 맞지 않을 때 오는 화면 */
export default function ForbiddenPage({ searchParams }: { searchParams: Params }) {
  return (
    <CardStage>
      <Card className="flex w-full max-w-[440px] flex-col gap-5 p-8">
        <h1 className="text-[26px] leading-tight font-extrabold tracking-[-0.03em]">
          볼 수 없는 화면입니다
        </h1>
        <Suspense fallback={<div className="h-[92px]" aria-hidden />}>
          <Message searchParams={searchParams} />
        </Suspense>
      </Card>
    </CardStage>
  );
}
