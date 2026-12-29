import type { Metadata } from "next";
import Link from "next/link";
import { Btn, Card, Container, Divider, Field } from "@/components/ui";

export const metadata: Metadata = { title: "로그인" };

export default function LoginPage() {
  return (
    <Container className="flex justify-center py-14">
      <Card className="flex w-full max-w-[440px] flex-col gap-5 p-8">
        <div>
          <h1 className="text-[24px] font-bold">로그인</h1>
          <p className="mt-1 text-sm text-muted">
            로그인은 아직 연결하기 전입니다. 아래에서 화면을 둘러볼 수 있습니다.
          </p>
        </div>

        <form className="flex flex-col gap-4">
          <Field label="이메일" name="email" type="email" placeholder="name@example.com" autoComplete="email" />
          <Field label="비밀번호" name="password" type="password" placeholder="비밀번호" autoComplete="current-password" />
          <Btn disabled>로그인 (준비 중)</Btn>
        </form>

        <Divider />

        <div className="flex flex-col gap-2.5">
          <p className="text-[13px] font-medium">로그인 없이 둘러보기</p>
          <Btn href="/client/projects" kind="outline">
            의뢰자 화면
          </Btn>
          <Btn href="/projects" kind="outline">
            수행자 화면
          </Btn>
          <Btn href="/manager/register" kind="outline">
            매니저 화면
          </Btn>
        </div>

        <p className="text-center text-sm text-muted">
          처음이신가요?{" "}
          <Link href="/signup" className="font-medium text-teal hover:underline">
            회원가입
          </Link>
        </p>
      </Card>
    </Container>
  );
}
