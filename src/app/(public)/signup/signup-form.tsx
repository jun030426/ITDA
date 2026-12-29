"use client";

import Link from "next/link";
import { useActionState } from "react";
import { EmailField, SubmitButton } from "@/components/form-parts";
import { Field } from "@/components/ui";
import { resendConfirm, signup, type AuthState } from "@/lib/auth-actions";

const INITIAL: AuthState = { status: "idle", message: "" };

const ROLE_CARD =
  "flex cursor-pointer flex-col gap-1.5 rounded-xl border border-line p-5 transition-colors hover:border-teal has-checked:border-teal has-checked:bg-teal-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal";

/**
 * 인증 메일을 보낸 뒤의 화면. 슈퍼베이스의 Confirm email이 켜져 있을 때만 나온다.
 * 꺼져 있으면(지금 정한 방식) 가입하자마자 로그인되어 이 화면을 거치지 않는다.
 */
function Sent({ email }: { email: string }) {
  const [state, action, pending] = useActionState(resendConfirm, INITIAL);
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[26px] leading-tight font-extrabold tracking-[-0.03em]">
          메일의 링크를 눌러 주세요
        </h1>
        <p className="mt-2 text-muted">
          <strong className="font-bold text-navy">{email}</strong>로 인증 메일을 보냈습니다. 메일에
          있는 링크를 누르면 가입이 끝납니다.
        </p>
      </div>
      <ul className="flex list-disc flex-col gap-1.5 rounded-lg bg-surface px-5 py-4 pl-9 text-sm text-muted">
        <li>메일이 안 보이면 스팸함을 확인해 주세요.</li>
        <li>가입한 이 브라우저에서 링크를 열면 바로 로그인됩니다.</li>
      </ul>
      <form action={action} className="flex flex-col gap-2">
        <input type="hidden" name="email" value={email} />
        <SubmitButton pending={pending} pendingLabel="보내는 중" kind="outline">
          인증 메일 다시 받기
        </SubmitButton>
        {state.status !== "idle" ? (
          <p
            role={state.status === "error" ? "alert" : "status"}
            className={`text-center text-[13px] ${state.status === "error" ? "text-danger" : "text-ok"}`}
          >
            {state.message}
          </p>
        ) : null}
      </form>
      <p className="text-center text-sm text-muted">
        인증을 마쳤나요?{" "}
        <Link href="/login" className="font-medium text-teal hover:underline">
          로그인
        </Link>
      </p>
    </div>
  );
}

export function SignupForm() {
  const [state, action, pending] = useActionState(signup, INITIAL);

  if (state.status === "sent" && state.email) return <Sent email={state.email} />;

  return (
    <form action={action} className="group flex flex-col gap-6">
      <div>
        <h1 className="text-[26px] leading-tight font-extrabold tracking-[-0.03em]">
          ITDA를 어떻게 이용하고 싶으세요?
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          하나를 고르고 이메일과 비밀번호를 정하면 바로 시작할 수 있습니다.
        </p>
      </div>

      <fieldset>
        <legend className="sr-only">이용 방법 고르기</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={ROLE_CARD}>
            <input
              type="radio"
              name="role"
              value="client"
              defaultChecked={state.role !== "partner"}
              className="role-client sr-only"
            />
            <span className="text-[13px] font-bold text-teal">의뢰자</span>
            <span className="text-lg leading-snug font-bold">외주를 맡기고 싶어요</span>
            <span className="text-sm text-muted">
              만들고 싶은 것을 알려 주면 매니저가 프로젝트를 등록해 드립니다.
            </span>
          </label>
          <label className={ROLE_CARD}>
            <input
              type="radio"
              name="role"
              value="partner"
              defaultChecked={state.role === "partner"}
              className="role-partner sr-only"
            />
            <span className="text-[13px] font-bold text-teal">수행자</span>
            <span className="text-lg leading-snug font-bold">외주를 받고 싶어요</span>
            <span className="text-sm text-muted">
              매니저가 등록한 프로젝트를 보고 과업 항목마다 답을 적어 지원합니다.
            </span>
          </label>
        </div>
      </fieldset>

      <div className="flex flex-col gap-4">
        <EmailField defaultValue={state.email} hint="로그인할 때 쓰는 주소입니다." required />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="비밀번호"
            name="password"
            type="password"
            placeholder="8자 이상"
            autoComplete="new-password"
            required
          />
          <Field
            label="비밀번호 다시 적기"
            name="password2"
            type="password"
            placeholder="한 번 더"
            autoComplete="new-password"
            required
          />
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        {state.status === "error" ? (
          <p role="alert" className="rounded-md bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
            {state.message}
          </p>
        ) : null}
        <SubmitButton pending={pending} pendingLabel="가입하는 중">
          가입하기
        </SubmitButton>
        <p className="hidden text-center text-[13px] text-muted group-has-[.role-client:checked]:block">
          가입하지 않아도{" "}
          <Link href="/consult" className="font-medium text-teal hover:underline">
            상담 신청
          </Link>
          은 할 수 있습니다.
        </p>
        <p className="hidden text-center text-[13px] text-muted group-has-[.role-partner:checked]:block">
          가입하지 않아도{" "}
          <Link href="/projects" className="font-medium text-teal hover:underline">
            모집 중인 프로젝트
          </Link>
          는 볼 수 있습니다.
        </p>
      </div>

      <p className="border-t border-line pt-5 text-center text-sm text-muted">
        이미 계정이 있나요?{" "}
        <Link href="/login" className="font-medium text-teal hover:underline">
          로그인
        </Link>
      </p>
    </form>
  );
}
