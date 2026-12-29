import type { Metadata } from "next";
import Link from "next/link";
import { Btn, Card, CardStage, Field } from "@/components/ui";

export const metadata: Metadata = { title: "회원가입" };

const ROLE_CARD =
  "flex cursor-pointer flex-col gap-1.5 rounded-xl border border-line p-5 transition-colors hover:border-teal has-checked:border-teal has-checked:bg-teal-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal";

/**
 * 회원가입.
 * 눈이 가는 순서: ① 어떤 일로 왔는지 고르는 큰 카드 두 장 → ② 고른 쪽에서 지금 할 수 있는 일(버튼) → ③ 준비 중인 가입 칸.
 * 가입은 아직 연결 전이라, 고른 역할에 맞는 다음 화면으로 보내는 버튼을 가장 눈에 띄게 둔다.
 */
export default function SignupPage() {
  return (
    <CardStage>
      <Card className="group flex w-full max-w-[560px] flex-col gap-6">
        <div>
          <h1 className="text-[26px] leading-tight font-extrabold tracking-[-0.03em]">
            ITDA를 어떻게 이용하고 싶으세요?
          </h1>
          <p className="mt-1.5 text-sm text-muted">하나를 고르면 지금 할 수 있는 일을 알려 드립니다.</p>
        </div>

        <fieldset>
          <legend className="sr-only">이용 방법 고르기</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={ROLE_CARD}>
              <input type="radio" name="role" value="client" defaultChecked className="role-client sr-only" />
              <span className="text-[13px] font-bold text-teal">의뢰자</span>
              <span className="text-lg leading-snug font-bold">외주를 맡기고 싶어요</span>
              <span className="text-sm text-muted">
                만들고 싶은 것을 알려 주면 매니저가 프로젝트를 등록해 드립니다.
              </span>
            </label>
            <label className={ROLE_CARD}>
              <input type="radio" name="role" value="partner" className="role-partner sr-only" />
              <span className="text-[13px] font-bold text-teal">수행자</span>
              <span className="text-lg leading-snug font-bold">외주를 받고 싶어요</span>
              <span className="text-sm text-muted">
                매니저가 등록한 프로젝트를 보고 과업 항목마다 답을 적어 지원합니다.
              </span>
            </label>
          </div>
        </fieldset>

        {/* 고른 역할에서 지금 할 수 있는 일 */}
        <div className="hidden flex-col gap-2 group-has-[.role-client:checked]:flex">
          <Btn href="/consult">상담 신청하러 가기</Btn>
          <p className="text-center text-[13px] text-muted">
            의뢰자는 가입하지 않아도 상담을 신청할 수 있습니다.
          </p>
        </div>
        <div className="hidden flex-col gap-2 group-has-[.role-partner:checked]:flex">
          <Btn href="/projects">모집 중인 프로젝트 보기</Btn>
          <p className="text-center text-[13px] text-muted">
            지금은 공고와 지원 화면을 예시로 볼 수 있습니다.
          </p>
        </div>

        <form className="flex flex-col gap-4 border-t border-line pt-6">
          <p className="text-sm text-muted">회원가입은 아직 연결하기 전입니다.</p>
          <Field label="이메일" name="email" type="email" placeholder="name@example.com" autoComplete="email" />
          <Field label="비밀번호" name="password" type="password" placeholder="비밀번호" autoComplete="new-password" />
          <Btn kind="ghost" disabled>
            회원가입 (준비 중)
          </Btn>
        </form>

        <p className="text-center text-sm text-muted">
          이미 계정이 있나요?{" "}
          <Link href="/login" className="font-medium text-teal hover:underline">
            로그인
          </Link>
        </p>
      </Card>
    </CardStage>
  );
}
