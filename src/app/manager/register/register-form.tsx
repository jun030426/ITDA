"use client";

import Link from "next/link";
import { useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { EmailField, SubmitButton } from "@/components/form-parts";
import { Card, Check, Divider, Field, INPUT_CLS, KV, Steps, Table, TextArea, btnClass } from "@/components/ui";
import { registerProject, type ActionState } from "@/lib/project-actions";

const LABELS = ["의뢰자와 개요", "예산과 일정", "과업 항목과 확인 방법", "확인"];
const CATEGORIES = ["웹", "앱", "업무 프로그램"];

type Row = { name: string; how: string; stage: number };
type StageRow = { name: string; percent: string };
export type FromConsult = {
  id: string;
  name: string;
  phone: string;
  wish: string;
  /** 로그인해서 신청했으면 그 계정의 이메일 */
  email: string | null;
  isGovFunded: boolean;
};

const ONE_STAGE: StageRow[] = [{ name: "지급", percent: "100" }];
type Preview = { client: string; title: string; category: string; amount: string; period: string; deadline: string };

const EMPTY_PREVIEW: Preview = { client: "", title: "", category: "", amount: "", period: "", deadline: "" };

/**
 * 매니저가 상담한 내용으로 프로젝트를 등록하는 4단계 양식.
 * 단계마다 칸을 숨기기만 해서 앞 단계에 적은 내용이 남는다. 마지막 단계에서 한 번에 저장한다.
 */
export function RegisterForm({ aside, consult }: { aside: ReactNode; consult: FromConsult | null }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [formKey, setFormKey] = useState(0);
  const [step, setStep] = useState(0);
  const [rows, setRows] = useState<Row[]>([{ name: "", how: "", stage: 1 }]);
  const [stages, setStages] = useState<StageRow[]>(ONE_STAGE);
  const stageSum = stages.reduce((a, x) => a + (Number(x.percent) || 0), 0);
  const [preview, setPreview] = useState<Preview>(EMPTY_PREVIEW);
  const [result, setResult] = useState<ActionState>({ status: "idle", message: "" });
  const [pending, startTransition] = useTransition();

  const filled = rows.filter((r) => r.name.trim() || r.how.trim());

  function update(i: number, key: "name" | "how", value: string) {
    setRows((prev) => prev.map((r, ri) => (ri === i ? { ...r, [key]: value } : r)));
  }

  function updateStage(i: number, key: keyof StageRow, value: string) {
    setStages((prev) => prev.map((x, xi) => (xi === i ? { ...x, [key]: value } : x)));
  }

  /** 단계를 빼면 그 단계에 있던 항목은 1단계로 옮긴다 */
  function removeStage(i: number) {
    setStages((prev) => {
      const next = prev.filter((_, xi) => xi !== i);
      return next.length === 1 ? [{ name: next[0].name || "지급", percent: "100" }] : next;
    });
    setRows((prev) =>
      prev.map((r) => ({ ...r, stage: r.stage === i + 1 ? 1 : r.stage > i + 1 ? r.stage - 1 : r.stage })),
    );
  }

  function go(next: number) {
    // 마지막 단계에서는 앞에서 적은 값을 모아 보여 준다
    if (next === LABELS.length - 1 && formRef.current) {
      const fd = new FormData(formRef.current);
      const v = (k: string) => String(fd.get(k) ?? "").trim();
      setPreview({
        client: v("clientEmail"),
        title: v("title"),
        category: v("category"),
        amount: v("amount"),
        period: v("period"),
        deadline: v("deadline"),
      });
    }
    setStep(next);
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (step < LABELS.length - 1) {
      go(step + 1);
      return;
    }
    const fd = new FormData(e.currentTarget);
    fd.set("tasks", JSON.stringify(rows));
    fd.set("stages", JSON.stringify(stages));
    startTransition(async () => {
      const r = await registerProject(fd);
      setResult(r);
      // 안내가 "2단계: …"로 시작하면 그 단계를 연다
      const at = /^(\d)단계/.exec(r.message);
      if (r.status === "error" && at) setStep(Number(at[1]) - 1);
    });
  }

  function reset() {
    setResult({ status: "idle", message: "" });
    setRows([{ name: "", how: "", stage: 1 }]);
    setStages(ONE_STAGE);
    setPreview(EMPTY_PREVIEW);
    setStep(0);
    setFormKey((k) => k + 1);
  }

  if (result.status === "done") {
    return (
      <Card className="flex flex-col gap-4 p-8">
        <div role="status">
          <p className="text-[13px] font-bold text-teal">등록 끝</p>
          <h2 className="mt-1 text-xl font-bold">{preview.title || "프로젝트"}를 등록했습니다</h2>
          <p className="mt-2 text-muted">
            의뢰자({preview.client})가 로그인해 &ldquo;내 프로젝트&rdquo;에서 내용을 확인하면 프로젝트 찾기에 공개됩니다.
            의뢰자에게 확인해 달라고 알려 주세요.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/manager/projects" className={btnClass("primary")}>
            프로젝트 관리로 가기
          </Link>
          <button type="button" onClick={reset} className={btnClass("ghost")}>
            하나 더 등록하기
          </button>
        </div>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Steps labels={LABELS} current={step} />

      <div className="flex flex-col items-start gap-6 lg:flex-row">
        <Card className="w-full min-w-0 flex-1 p-8">
          <form key={formKey} ref={formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
            {consult ? <input type="hidden" name="consultationId" value={consult.id} /> : null}
            <div className={step === 0 ? "flex flex-col gap-4" : "hidden"}>
              <h2 className="text-xl font-bold">1. 의뢰자와 개요</h2>
              {consult ? (
                <div className="flex flex-col gap-1 rounded-lg border border-teal/25 bg-teal-soft p-4 text-sm">
                  <p className="text-[13px] font-bold text-teal">이 상담 신청으로 등록합니다</p>
                  <p className="font-medium">
                    {consult.name} · {consult.phone}
                  </p>
                  <p className="line-clamp-3 text-muted">{consult.wish}</p>
                  <p className="text-[13px] text-muted">등록하면 이 상담 신청은 &ldquo;프로젝트 등록함&rdquo;으로 바뀝니다.</p>
                </div>
              ) : null}
              <div className="grid gap-3 sm:grid-cols-2">
                <EmailField
                  label="의뢰자 이메일"
                  name="clientEmail"
                  autoComplete="off"
                  defaultValue={consult?.email ?? undefined}
                  hint="의뢰자가 회원가입할 때 쓴 주소입니다."
                  required
                />
                <Field label="의뢰자 구분" name="clientKind" placeholder="예: 개인사업자, 법인" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="상담한 날" name="consultDate" type="date" />
                <label className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium">
                    분야<span className="text-danger"> *</span>
                  </span>
                  <select name="category" defaultValue="웹" className={INPUT_CLS}>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <Field label="프로젝트 이름" name="title" placeholder="예: 온라인 주문 사이트 만들기" required />
              <TextArea
                label="프로젝트 설명"
                name="summary"
                rows={4}
                placeholder="무엇을 만드는 일인지, 개발을 모르는 사람도 알 수 있게 적습니다"
                required
              />
              <Field
                label="핵심 낱말"
                name="tags"
                placeholder="예: 주문, 관리자 화면, 휴대폰 화면"
                hint="쉼표로 나눠 5개까지 적습니다. 공고 목록에 작은 표시로 나옵니다."
              />
              <Check
                name="isGovFunded"
                label="정부지원사업 또는 연구 과제입니다"
                defaultChecked={consult?.isGovFunded ?? false}
              />
            </div>

            <div className={step === 1 ? "flex flex-col gap-4" : "hidden"}>
              <h2 className="text-xl font-bold">2. 예산과 일정</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label="예상 금액 (만 원, 부가세 별도)"
                  name="amount"
                  placeholder="예: 1450"
                  hint="숫자만 적습니다. 1450은 1,450만 원입니다."
                  required
                />
                <Field label="예상 기간 (일)" name="period" placeholder="예: 60" required />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="예상 시작일" name="start" type="date" />
                <Field label="지원 마감일" name="deadline" type="date" required />
              </div>
            </div>

            <div className={step === 2 ? "flex flex-col gap-4" : "hidden"}>
              <h2 className="text-xl font-bold">3. 과업 항목과 확인 방법</h2>
              <p className="text-sm text-muted">
                항목마다 개발을 모르는 의뢰자가 따라 할 수 있는 확인 방법을 적습니다. 계약할 때 수행자와 함께 다시 봅니다.
              </p>
              <ul className="flex flex-col gap-2.5">
                {rows.map((r, i) => (
                  <li
                    key={i}
                    className={`grid items-center gap-2.5 ${
                      stages.length > 1 ? "sm:grid-cols-[20px_180px_1fr_130px_auto]" : "sm:grid-cols-[20px_200px_1fr_auto]"
                    }`}
                  >
                    <span className="text-sm font-bold text-faint">{i + 1}</span>
                    <input
                      aria-label={`${i + 1}번 과업 항목`}
                      className={INPUT_CLS}
                      value={r.name}
                      maxLength={80}
                      placeholder="예: 회원가입과 로그인"
                      onChange={(e) => update(i, "name", e.target.value)}
                    />
                    <input
                      aria-label={`${i + 1}번 확인 방법`}
                      className={INPUT_CLS}
                      value={r.how}
                      maxLength={300}
                      placeholder="예: 시험 계정으로 가입한 뒤 다시 로그인해 본다"
                      onChange={(e) => update(i, "how", e.target.value)}
                    />
                    {stages.length > 1 ? (
                      <select
                        aria-label={`${i + 1}번 항목의 지급 단계`}
                        className={INPUT_CLS}
                        value={r.stage}
                        onChange={(e) =>
                          setRows((prev) => prev.map((x, xi) => (xi === i ? { ...x, stage: Number(e.target.value) } : x)))
                        }
                      >
                        {stages.map((x, xi) => (
                          <option key={xi} value={xi + 1}>
                            {xi + 1}단계 {x.name}
                          </option>
                        ))}
                      </select>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setRows((prev) => (prev.length > 1 ? prev.filter((_, ri) => ri !== i) : prev))}
                      disabled={rows.length === 1}
                      className="justify-self-start text-[13px] text-muted hover:text-danger disabled:opacity-40"
                    >
                      빼기
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => setRows((prev) => [...prev, { name: "", how: "", stage: 1 }])}
                disabled={rows.length >= 30}
                className={btnClass("outline", "sm", "self-start")}
              >
                + 항목 추가
              </button>

              <div className="mt-2 flex flex-col gap-3 rounded-lg border border-line p-4">
                <div>
                  <h3 className="font-bold">지급 단계</h3>
                  <p className="mt-0.5 text-[13px] text-muted">
                    나누지 않으면 모든 항목의 점검이 끝난 뒤 한 번에 지급을 승인합니다. 나누면 단계마다 그 단계의 항목을
                    점검하고 완료 보고를 보냅니다. 몇 단계로, 몇 %씩 나눌지는 의뢰자와 상담한 대로 적습니다.
                  </p>
                </div>
                <ul className="flex flex-col gap-2">
                  {stages.map((x, i) => (
                    <li key={i} className="grid items-center gap-2 grid-cols-[52px_1fr_84px_auto]">
                      <span className="text-sm font-bold text-faint">{i + 1}단계</span>
                      <input
                        aria-label={`${i + 1}단계 이름`}
                        className={INPUT_CLS}
                        value={x.name}
                        maxLength={30}
                        placeholder="단계 이름"
                        onChange={(e) => updateStage(i, "name", e.target.value)}
                      />
                      <span className="flex items-center gap-1">
                        <input
                          aria-label={`${i + 1}단계 비율(%)`}
                          className={INPUT_CLS}
                          value={x.percent}
                          inputMode="numeric"
                          maxLength={3}
                          onChange={(e) => updateStage(i, "percent", e.target.value.replace(/[^\d]/g, ""))}
                        />
                        <span className="text-sm text-muted">%</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => removeStage(i)}
                        disabled={stages.length === 1}
                        className="text-[13px] text-muted hover:text-danger disabled:opacity-40"
                      >
                        빼기
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setStages((prev) => [...prev, { name: "", percent: "" }])}
                    disabled={stages.length >= 10}
                    className={btnClass("outline", "sm")}
                  >
                    + 단계 나누기
                  </button>
                  <p className={`text-sm ${stageSum === 100 ? "text-muted" : "font-medium text-danger"}`}>
                    비율의 합 {stageSum}% {stageSum === 100 ? "" : "(100이어야 합니다)"}
                  </p>
                </div>
              </div>
            </div>

            <div className={step === 3 ? "flex flex-col gap-4" : "hidden"}>
              <h2 className="text-xl font-bold">4. 확인</h2>
              <p className="text-sm text-muted">
                등록하면 의뢰자의 &ldquo;내 프로젝트&rdquo;에 나타납니다. 의뢰자가 확인하면 프로젝트 찾기에 공개됩니다.
              </p>
              <div className="rounded-lg bg-surface p-5">
                <KV
                  rows={[
                    ["의뢰자", preview.client || "아직 적지 않음"],
                    ["프로젝트", preview.title || "아직 적지 않음"],
                    ["분야", preview.category],
                    ["예상 금액", preview.amount ? `${preview.amount}만 원` : "아직 적지 않음"],
                    ["예상 기간", preview.period ? `${preview.period}일` : "아직 적지 않음"],
                    ["지원 마감일", preview.deadline || "아직 고르지 않음"],
                    ["과업 항목", `${filled.length}개`],
                    [
                      "지급 단계",
                      stages.length > 1
                        ? stages.map((x) => `${x.name || "이름 없음"} ${x.percent || 0}%`).join(" → ")
                        : "한 번에 지급",
                    ],
                  ]}
                />
              </div>
              <Table
                head={stages.length > 1 ? ["번호", "과업 항목", "확인 방법", "지급 단계"] : ["번호", "과업 항목", "확인 방법"]}
                widths={["w-[60px]", "w-[190px]"]}
                rows={filled.map((r, i) => [
                  i + 1,
                  <span key="n" className="font-medium">
                    {r.name || "아직 적지 않음"}
                  </span>,
                  r.how || "아직 적지 않음",
                  ...(stages.length > 1 ? [`${r.stage}단계 ${stages[r.stage - 1]?.name ?? ""}`] : []),
                ])}
              />
            </div>

            {result.status === "error" ? (
              <p role="alert" className="rounded-md bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
                {result.message}
              </p>
            ) : null}

            <Divider />
            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                disabled={step === 0 || pending}
                className={btnClass("ghost")}
              >
                이전
              </button>
              {step < LABELS.length - 1 ? (
                <button type="submit" className={btnClass("primary")}>
                  다음
                </button>
              ) : (
                <SubmitButton pending={pending} pendingLabel="등록하는 중" block={false}>
                  프로젝트 등록하기
                </SubmitButton>
              )}
            </div>
          </form>
        </Card>

        <Card tone="gray" className="flex w-full flex-col gap-3 lg:w-[320px] lg:shrink-0">
          <div>
            <h2 className="font-bold">최근 상담 신청</h2>
            <p className="mt-0.5 text-xs text-muted">사이트의 상담 신청 양식으로 들어온 것입니다.</p>
          </div>
          {aside}
          <Link href="/manager/consults" className="text-sm font-medium text-teal hover:underline">
            상담 신청 모두 보기 →
          </Link>
        </Card>
      </div>
    </div>
  );
}
