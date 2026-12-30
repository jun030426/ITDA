"use client";

import { useActionState, type ReactNode } from "react";
import type { ActionState } from "@/lib/project-actions";
import { SubmitButton } from "./form-parts";

const INITIAL: ActionState = { status: "idle", message: "" };

/**
 * 버튼 하나로 끝나는 일(확인, 계약, 확인 요청, 완료 보고, 지급 결정)에 쓴다.
 * 저장하는 동안에는 버튼을 잠그고 돌아가는 표시를 보여 준다. 안 되면 까닭을 버튼 아래에 적는다.
 */
export function ActionButton({
  action,
  fields,
  pendingLabel,
  kind = "primary",
  size = "md",
  block = true,
  disabled = false,
  children,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  /** 함께 보내는 값 */
  fields: Record<string, string>;
  pendingLabel: string;
  kind?: "primary" | "outline" | "ghost";
  size?: "md" | "sm";
  block?: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, INITIAL);
  return (
    <form action={formAction} className={`flex flex-col gap-2 ${block ? "w-full" : ""}`}>
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <SubmitButton
        pending={pending}
        pendingLabel={pendingLabel}
        kind={kind}
        size={size}
        block={block}
        disabled={disabled}
      >
        {children}
      </SubmitButton>
      {state.status === "error" ? (
        <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-[13px] text-danger">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
