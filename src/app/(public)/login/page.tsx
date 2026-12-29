import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, CardStage } from "@/components/ui";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "로그인" };

/**
 * 로그인.
 * 눈이 가는 순서: ① 제목 → ② 이메일·비밀번호 → ③ 로그인 버튼 하나 → ④ 회원가입 링크.
 * 로그인하면 권한에 맞는 첫 화면으로 간다(의뢰자: 내 프로젝트, 수행자: 프로젝트 찾기, 매니저: 프로젝트 등록).
 */
export default function LoginPage() {
  return (
    <CardStage>
      <Card className="flex w-full max-w-[440px] flex-col gap-5 p-8">
        <div>
          <h1 className="text-[26px] leading-tight font-extrabold tracking-[-0.03em]">로그인</h1>
          <p className="mt-1.5 text-sm text-muted">
            로그인하면 내 권한에 맞는 화면으로 갑니다.
          </p>
        </div>
        {/* 주소의 ?next= 값을 읽으므로 Suspense 안에 둔다 */}
        <Suspense fallback={<div className="h-[260px]" aria-hidden />}>
          <LoginForm />
        </Suspense>
      </Card>
    </CardStage>
  );
}
