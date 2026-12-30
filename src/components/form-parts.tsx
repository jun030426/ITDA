"use client";

import { useId, useState, type ReactNode } from "react";
import { INPUT_CLS, btnClass } from "./ui";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/**
 * 이메일 칸. 형식 검사는 칸을 벗어날 때(다음 칸으로 넘어갈 때)만 한다.
 * 적는 동안에는 검사하지 않고, 다시 적기 시작하면 앞서 나온 안내를 지운다.
 */
export function EmailField({
  label = "이메일",
  name = "email",
  placeholder = "name@example.com",
  defaultValue,
  autoComplete = "email",
  hint,
  required,
}: {
  label?: string;
  name?: string;
  placeholder?: string;
  defaultValue?: string;
  autoComplete?: string;
  hint?: string;
  required?: boolean;
}) {
  const [invalid, setInvalid] = useState(false);
  const noteId = useId();
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium">
        {label}
        {required ? <span className="text-danger"> *</span> : null}
      </span>
      <input
        className={`${INPUT_CLS} ${invalid ? "border-danger focus:border-danger focus:ring-danger/20" : ""}`}
        name={name}
        type="email"
        inputMode="email"
        placeholder={placeholder}
        required={required}
        defaultValue={defaultValue}
        autoComplete={autoComplete}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid || hint ? noteId : undefined}
        onBlur={(e) => {
          const v = e.currentTarget.value.trim();
          setInvalid(v !== "" && !EMAIL_RE.test(v));
        }}
        onChange={() => {
          if (invalid) setInvalid(false);
        }}
      />
      {invalid ? (
        <span id={noteId} role="alert" className="text-xs text-danger">
          이메일 주소 형식이 아닙니다. name@example.com처럼 적어 주세요.
        </span>
      ) : hint ? (
        <span id={noteId} className="text-xs text-muted">
          {hint}
        </span>
      ) : null}
    </label>
  );
}

/** 저장하는 동안 돌아가는 표시 */
export function Spinner() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="size-[18px] animate-spin motion-reduce:animate-[spin_2.4s_linear_infinite]"
      fill="none"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/**
 * 양식을 보내는 버튼. 보내는 동안에는 잠그고(두 번 눌리지 않게) 돌아가는 표시를 보여 준다.
 */
export function SubmitButton({
  pending,
  pendingLabel,
  kind = "primary",
  size = "md",
  block = true,
  disabled = false,
  children,
}: {
  pending: boolean;
  pendingLabel: string;
  kind?: "primary" | "outline" | "ghost";
  size?: "md" | "sm";
  /** 칸의 너비를 다 채울지. 목록 안의 작은 버튼은 false */
  block?: boolean;
  /** 보내는 중이 아니어도 누를 수 없게 할 때 */
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      aria-busy={pending || undefined}
      className={btnClass(kind, size, `${block ? "w-full" : ""} gap-2 disabled:cursor-not-allowed`)}
    >
      {pending ? <Spinner /> : null}
      <span aria-live="polite">{pending ? pendingLabel : children}</span>
    </button>
  );
}
