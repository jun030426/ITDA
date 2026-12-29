"use client";

import { useActionState, useRef, useState } from "react";
import { Card, Check, Field, INPUT_CLS, btnClass } from "@/components/ui";
import { submitConsult, type ConsultState } from "./actions";

const INITIAL: ConsultState = { status: "idle", message: "" };

/**
 * 빈 칸 앞에서 무엇을 써야 할지 몰라 멈추지 않도록, 눌러서 시작할 수 있는 예시 문장.
 * [버튼 글, 칸에 들어가는 문장]
 */
const STARTERS: [string, string][] = [
  ["주문 받는 사이트", "손님이 상품을 보고 주문할 수 있는 사이트를 만들고 싶습니다. "],
  ["예약 받는 사이트", "손님이 빈 시간을 보고 예약할 수 있는 사이트를 만들고 싶습니다. "],
  ["가게·회사 소개", "우리 가게(회사)를 소개하고 문의를 받는 홈페이지를 만들고 싶습니다. "],
  ["직원용 프로그램", "지금 엑셀로 하는 일을 직원들이 함께 쓰는 프로그램으로 바꾸고 싶습니다. "],
];

export function ConsultForm() {
  const [state, action, pending] = useActionState(submitConsult, INITIAL);
  const [wish, setWish] = useState("");
  const wishRef = useRef<HTMLTextAreaElement>(null);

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

  const start = (sentence: string) => {
    setWish((now) => (now.trim() ? `${now.trimEnd()}\n${sentence}` : sentence));
    wishRef.current?.focus();
  };

  return (
    <Card className="w-full flex-1 p-6 sm:p-8">
      <form action={action} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <label htmlFor="wish" className="text-base font-bold">
            무엇을 만들고 싶으신가요?
            <span className="text-danger"> *</span>
          </label>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="예시 문장으로 시작하기">
            <span className="text-[13px] text-muted">눌러서 시작</span>
            {STARTERS.map(([label, sentence]) => (
              <button
                key={label}
                type="button"
                onClick={() => start(sentence)}
                className="h-8 rounded-full border border-line bg-white px-3 text-[13px] font-medium text-navy transition-colors hover:border-teal hover:text-teal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
              >
                {label}
              </button>
            ))}
          </div>
          <textarea
            id="wish"
            ref={wishRef}
            name="wish"
            required
            rows={4}
            value={wish}
            onChange={(e) => setWish(e.target.value)}
            className={INPUT_CLS}
            placeholder="평소 쓰는 말로 적어 주세요. 개발 용어로 쓰지 않아도 됩니다"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="이름" name="name" required defaultValue={v?.name} placeholder="담당자 이름" autoComplete="name" />
          <Field label="연락처" name="phone" required type="tel" defaultValue={v?.phone} placeholder="휴대폰 번호" autoComplete="tel" />
          <Field label="연락받기 편한 때" name="contactTime" defaultValue={v?.contactTime} placeholder="예: 평일 오후" />
        </div>

        <div className="flex flex-col gap-2.5">
          <Check name="isGovFunded" defaultChecked={v?.isGovFunded} label="정부지원사업 또는 연구 과제입니다" />
          <Check
            name="agree"
            required
            defaultChecked={v?.agreed}
            label="상담 연락을 위해 이름과 연락처를 수집·이용하는 데 동의합니다"
          />
        </div>

        {state.message ? (
          <p role="alert" className={`rounded-md px-4 py-3 text-sm ${tone}`}>
            {state.message}
          </p>
        ) : null}

        <div className="flex flex-col gap-2">
          <button type="submit" disabled={pending} className={btnClass("primary", "md", "w-full")}>
            {pending ? "보내는 중" : "상담 신청하기"}
          </button>
          <p className="text-center text-[13px] text-muted">
            신청하면 매니저가 연락드립니다. 프로젝트는 매니저가 대신 등록합니다.
          </p>
        </div>
      </form>
    </Card>
  );
}
