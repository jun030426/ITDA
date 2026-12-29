"use client";

import { useState } from "react";
import { Card, Check, Divider, Field, KV, Steps, Table, TextArea, btnClass } from "@/components/ui";

const LABELS = ["의뢰자와 개요", "예산과 일정", "과업 항목과 확인 방법", "확인"];

type Row = { name: string; how: string };

const INPUT =
  "w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-sm placeholder:text-faint focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20";

/** 매니저가 상담한 내용으로 프로젝트를 등록하는 4단계 양식 */
export function RegisterForm({ initialRows }: { initialRows: Row[] }) {
  const [step, setStep] = useState(0);
  const [rows, setRows] = useState<Row[]>(initialRows);
  const [sent, setSent] = useState(false);

  function update(i: number, key: keyof Row, value: string) {
    setRows((prev) => prev.map((r, ri) => (ri === i ? { ...r, [key]: value } : r)));
  }

  return (
    <div className="flex flex-col gap-6">
      <Steps labels={LABELS} current={step} />

      <div className="flex flex-col items-start gap-6 lg:flex-row">
        <Card className="flex w-full min-w-0 flex-1 flex-col gap-4 p-8">
          {/* 단계마다 칸을 숨기기만 해서, 앞 단계에 적은 내용이 남는다 */}
          <div className={step === 0 ? "flex flex-col gap-4" : "hidden"}>
            <h2 className="text-xl font-bold">1. 의뢰자와 개요</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="의뢰자" name="client" defaultValue="ab****" />
              <Field label="상담한 날" name="consultDate" placeholder="0000-00-00" />
            </div>
            <Field label="프로젝트 이름" name="title" defaultValue="온라인 주문 사이트 만들기" />
            <TextArea
              label="프로젝트 설명"
              name="summary"
              rows={4}
              defaultValue="손님이 상품을 보고 주문할 수 있고, 사장님이 상품을 직접 올리고 주문을 확인하는 사이트."
            />
            <Check name="isGovFunded" label="정부지원사업 또는 연구 과제입니다" />
          </div>

          <div className={step === 1 ? "flex flex-col gap-4" : "hidden"}>
            <h2 className="text-xl font-bold">2. 예산과 일정</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="예상 금액 (부가세 별도)" name="amount" placeholder="예: 000만 원" />
              <Field label="예상 기간" name="period" placeholder="예: 00일" />
            </div>
            <Field label="예상 시작일" name="start" placeholder="0000-00-00" />
            <Field label="지원 마감일" name="deadline" placeholder="0000-00-00" />
          </div>

          <div className={step === 2 ? "flex flex-col gap-4" : "hidden"}>
            <h2 className="text-xl font-bold">3. 과업 항목과 확인 방법</h2>
            <p className="text-sm text-muted">
              항목마다 개발을 모르는 의뢰자가 따라 할 수 있는 확인 방법을 적습니다. 계약할 때 수행자와 함께 다시 봅니다.
            </p>
            <ul className="flex flex-col gap-2.5">
              {rows.map((r, i) => (
                <li key={i} className="grid items-center gap-2.5 sm:grid-cols-[20px_200px_1fr_auto]">
                  <span className="text-sm font-bold text-faint">{i + 1}</span>
                  <input
                    aria-label={`${i + 1}번 과업 항목`}
                    className={INPUT}
                    value={r.name}
                    placeholder="과업 항목"
                    onChange={(e) => update(i, "name", e.target.value)}
                  />
                  <input
                    aria-label={`${i + 1}번 확인 방법`}
                    className={INPUT}
                    value={r.how}
                    placeholder="확인 방법"
                    onChange={(e) => update(i, "how", e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setRows((prev) => prev.filter((_, ri) => ri !== i))}
                    className="justify-self-start text-[13px] text-muted hover:text-danger"
                  >
                    빼기
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setRows((prev) => [...prev, { name: "", how: "" }])}
              className={btnClass("outline", "sm", "self-start")}
            >
              + 항목 추가
            </button>
          </div>

          <div className={step === 3 ? "flex flex-col gap-4" : "hidden"}>
            <h2 className="text-xl font-bold">4. 확인</h2>
            <p className="text-sm text-muted">
              의뢰자에게 이 내용을 보내 확인을 받습니다. 의뢰자가 확인하면 프로젝트 찾기에 공개됩니다.
            </p>
            <div className="rounded-lg bg-surface p-5">
              <KV
                rows={[
                  ["의뢰자", "ab****"],
                  ["과업 항목", `${rows.filter((r) => r.name.trim()).length}개`],
                ]}
              />
            </div>
            <Table
              head={["번호", "과업 항목", "확인 방법"]}
              widths={["w-[60px]", "w-[190px]"]}
              rows={rows
                .filter((r) => r.name.trim())
                .map((r, i) => [i + 1, <span key="n" className="font-medium">{r.name}</span>, r.how || "아직 적지 않음"])}
            />
            {sent ? (
              <p role="status" className="rounded-md bg-teal-soft px-4 py-3 text-sm text-teal">
                예시 화면이라 확인 요청은 실제로 보내지지 않았습니다.
              </p>
            ) : null}
          </div>

          <Divider />
          <div className="flex flex-wrap justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              className={btnClass("ghost")}
            >
              이전
            </button>
            {step < LABELS.length - 1 ? (
              <button type="button" onClick={() => setStep((s) => s + 1)} className={btnClass("primary")}>
                다음
              </button>
            ) : (
              <button type="button" onClick={() => setSent(true)} className={btnClass("primary")}>
                의뢰자에게 확인 요청
              </button>
            )}
          </div>
        </Card>

        <Card tone="gray" className="flex w-full flex-col gap-3 lg:w-[320px] lg:shrink-0">
          <h2 className="font-bold">상담 메모</h2>
          <p className="text-xs text-muted">의뢰자가 한 말 (예시)</p>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
            <li>손님이 주문할 수 있으면 좋겠다</li>
            <li>내가 상품을 직접 올리고 싶다</li>
            <li>휴대폰에서도 돼야 한다</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
