"use client";

import { useActionState } from "react";
import { Card, Check, Divider, Field, TextArea, btnClass } from "@/components/ui";
import { submitConsult, type ConsultState } from "./actions";

const INITIAL: ConsultState = { status: "idle", message: "" };

export function ConsultForm() {
  const [state, action, pending] = useActionState(submitConsult, INITIAL);

  if (state.status === "saved") {
    return (
      <Card className="flex flex-1 flex-col gap-3 p-8" tone="white">
        <h2 className="text-xl font-bold">신청을 받았습니다</h2>
        <p role="status" className="text-muted">
          {state.message}
        </p>
      </Card>
    );
  }

  const v = state.values;
  const tone =
    state.status === "not-connected"
      ? "bg-warn-soft text-warn"
      : "bg-danger-soft text-danger";

  return (
    <Card className="flex-1 p-8">
      <form action={action} className="flex flex-col gap-4">
        <TextArea
          label="만들고 싶은 것"
          name="wish"
          required
          defaultValue={v?.wish}
          placeholder="평소 쓰는 말로 적어 주세요. 개발 용어로 쓰지 않아도 됩니다"
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="이름" name="name" required defaultValue={v?.name} placeholder="담당자 이름" autoComplete="name" />
          <Field label="연락처" name="phone" required type="tel" defaultValue={v?.phone} placeholder="휴대폰 번호" autoComplete="tel" />
        </div>
        <Field label="연락받기 편한 때" name="contactTime" defaultValue={v?.contactTime} placeholder="예: 평일 오후" />
        <Check name="isGovFunded" defaultChecked={v?.isGovFunded} label="정부지원사업 또는 연구 과제입니다" />
        <Divider />
        <Check
          name="agree"
          required
          defaultChecked={v?.agreed}
          label="상담 연락을 위해 이름과 연락처를 수집·이용하는 데 동의합니다"
        />
        {state.message ? (
          <p role="alert" className={`rounded-md px-4 py-3 text-sm ${tone}`}>
            {state.message}
          </p>
        ) : null}
        <div className="flex justify-end">
          <button type="submit" disabled={pending} className={btnClass("primary")}>
            {pending ? "보내는 중" : "상담 신청하기"}
          </button>
        </div>
      </form>
    </Card>
  );
}
