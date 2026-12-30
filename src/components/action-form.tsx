"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import type { ActionState } from "@/lib/project-actions";
import { SubmitButton } from "./form-parts";

/**
 * 칸이 여러 개인 작은 양식(내 정보, 납기 연장, 상담 처리, 인도 기록)에 쓴다.
 * 저장하는 동안 버튼을 잠그고 돌아가는 표시를 보여 준다. 저장하지 못해도 적은 내용은 그대로 남는다.
 */
export function ActionForm({
  action,
  fields,
  submitLabel,
  pendingLabel,
  kind = "primary",
  size = "md",
  block = false,
  className = "flex flex-col gap-4",
  children,
}: {
  action: (formData: FormData) => Promise<ActionState>;
  /** 함께 보내는 값 */
  fields?: Record<string, string>;
  submitLabel: string;
  pendingLabel: string;
  kind?: "primary" | "outline" | "ghost";
  size?: "md" | "sm";
  block?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const [state, setState] = useState<ActionState>({ status: "idle", message: "" });
  const [pending, startTransition] = useTransition();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      setState(await action(fd));
    });
  }

  return (
    <form onSubmit={onSubmit} onChange={() => state.status !== "idle" && setState({ status: "idle", message: "" })} className={className}>
      {Object.entries(fields ?? {}).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {children}
      {state.status !== "idle" ? (
        <p
          role={state.status === "error" ? "alert" : "status"}
          className={`rounded-md px-3.5 py-2.5 text-sm ${
            state.status === "error" ? "bg-danger-soft text-danger" : "bg-ok-soft text-ok"
          }`}
        >
          {state.message}
        </p>
      ) : null}
      <div className={block ? "" : "self-start"}>
        <SubmitButton pending={pending} pendingLabel={pendingLabel} kind={kind} size={size} block={block}>
          {submitLabel}
        </SubmitButton>
      </div>
    </form>
  );
}
