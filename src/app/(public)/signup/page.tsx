import type { Metadata } from "next";
import { Card, CardStage } from "@/components/ui";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "회원가입" };

/**
 * 회원가입. 의뢰자와 수행자만 직접 가입한다. 매니저 계정은 대표자가 만들어 준다.
 * 눈이 가는 순서: ① 어떤 일로 왔는지 고르는 큰 카드 두 장 → ② 이메일·비밀번호 → ③ 가입 버튼 하나.
 * 가입 버튼을 누르면 이메일 인증 없이 바로 가입되고 로그인된다.
 */
export default function SignupPage() {
  return (
    <CardStage>
      <Card className="w-full max-w-[560px]">
        <SignupForm />
      </Card>
    </CardStage>
  );
}
