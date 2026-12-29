"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { EmailField, SubmitButton } from "@/components/form-parts";
import { Field } from "@/components/ui";
import { login, type AuthState } from "@/lib/auth-actions";

const INITIAL: AuthState = { status: "idle", message: "" };

/** 다른 화면에서 넘어왔을 때 위에 보여 주는 안내 */
const NOTICES: Record<string, string> = {
  confirmed:
    "인증 링크를 열었습니다. 로그인해 주세요. 로그인이 안 되면 회원가입 화면에서 인증 메일을 다시 받아 주세요.",
  "link-invalid":
    "인증 링크가 만료되었거나 이미 쓰였습니다. 로그인이 안 되면 회원가입 화면에서 인증 메일을 다시 받아 주세요.",
};

export function LoginForm() {
  const [state, action, pending] = useActionState(login, INITIAL);
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const notice = NOTICES[params.get("notice") ?? ""] ?? (next ? "로그인이 필요한 화면입니다." : "");

  return (
    <form action={action} className="flex flex-col gap-4">
      {notice && state.status === "idle" ? (
        <p role="status" className="rounded-md bg-teal-soft px-3.5 py-2.5 text-sm text-teal-dark">
          {notice}
        </p>
      ) : null}
      {state.status === "error" ? (
        <p role="alert" className="rounded-md bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
          {state.message}
        </p>
      ) : null}
      <input type="hidden" name="next" value={next} />
      <EmailField defaultValue={state.email} required />
      <Field
        label="비밀번호"
        name="password"
        type="password"
        placeholder="비밀번호"
        autoComplete="current-password"
        required
      />
      <SubmitButton pending={pending} pendingLabel="로그인하는 중">
        로그인
      </SubmitButton>
      <p className="text-center text-sm text-muted">
        처음이신가요?{" "}
        <Link href="/signup" className="font-medium text-teal hover:underline">
          회원가입
        </Link>
      </p>
    </form>
  );
}
