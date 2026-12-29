import type { Metadata } from "next";
import Link from "next/link";
import { Btn, Card, Container, Field } from "@/components/ui";

export const metadata: Metadata = { title: "회원가입" };

export default function SignupPage() {
  return (
    <Container className="flex justify-center py-14">
      <Card className="flex w-full max-w-[440px] flex-col gap-5 p-8">
        <div>
          <h1 className="text-[24px] font-bold">회원가입</h1>
          <p className="mt-1 text-sm text-muted">
            회원가입은 아직 연결하기 전입니다. 외주를 맡기려면 상담 신청부터 해 주세요.
          </p>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-[13px] font-medium">어떤 일로 오셨나요?</legend>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-line px-4 py-3 text-sm has-checked:border-teal has-checked:bg-teal-soft">
              <input type="radio" name="role" value="client" defaultChecked className="accent-teal" />
              외주를 맡기려고
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-line px-4 py-3 text-sm has-checked:border-teal has-checked:bg-teal-soft">
              <input type="radio" name="role" value="partner" className="accent-teal" />
              외주를 받으려고
            </label>
          </div>
        </fieldset>

        <form className="flex flex-col gap-4">
          <Field label="이메일" name="email" type="email" placeholder="name@example.com" autoComplete="email" />
          <Field label="비밀번호" name="password" type="password" placeholder="비밀번호" autoComplete="new-password" />
          <Btn disabled>회원가입 (준비 중)</Btn>
        </form>

        <Btn href="/consult" kind="outline">
          상담 신청하러 가기
        </Btn>

        <p className="text-center text-sm text-muted">
          이미 계정이 있나요?{" "}
          <Link href="/login" className="font-medium text-teal hover:underline">
            로그인
          </Link>
        </p>
      </Card>
    </Container>
  );
}
