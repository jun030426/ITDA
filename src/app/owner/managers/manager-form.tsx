"use client";

import { useActionState } from "react";
import { EmailField, SubmitButton } from "@/components/form-parts";
import { Card, CardTitle, Field } from "@/components/ui";
import { createManager, type AuthState } from "@/lib/auth-actions";

const INITIAL: AuthState = { status: "idle", message: "" };

/** 매니저 계정 만들기. 매니저는 직접 가입하지 않고, 대표자가 여기서 만든 계정으로 로그인한다 */
export function ManagerForm() {
  const [state, action, pending] = useActionState(createManager, INITIAL);
  return (
    <Card className="flex flex-col gap-5">
      <div>
        <CardTitle>매니저 계정 만들기</CardTitle>
        <p className="mt-1 text-sm text-muted">
          만든 계정은 이메일 인증 없이 바로 로그인할 수 있습니다.
        </p>
      </div>
      {/* 만들기에 성공하면 칸을 비운다 */}
      <form action={action} key={state.status === "done" ? state.message : "form"} className="flex flex-col gap-4">
        <Field label="매니저 이름" name="name" placeholder="이름" defaultValue={state.name} required />
        <EmailField autoComplete="off" defaultValue={state.email} required />
        <Field
          label="처음 비밀번호"
          name="password"
          type="password"
          placeholder="8자 이상"
          autoComplete="new-password"
          hint="매니저에게 직접 알려 주세요. 화면에는 다시 나오지 않습니다."
          required
        />
        {state.status === "error" ? (
          <p role="alert" className="rounded-md bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
            {state.message}
          </p>
        ) : null}
        {state.status === "done" ? (
          <p role="status" className="rounded-md bg-ok-soft px-3.5 py-2.5 text-sm text-ok">
            {state.message}
          </p>
        ) : null}
        <SubmitButton pending={pending} pendingLabel="계정을 만드는 중">
          매니저 계정 만들기
        </SubmitButton>
      </form>
    </Card>
  );
}
