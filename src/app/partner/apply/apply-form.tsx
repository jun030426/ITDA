"use client";

import { useState, useTransition, type FormEvent } from "react";
import { SubmitButton } from "@/components/form-parts";
import { Card, CardTitle, Chip, Field, INPUT_CLS, KV, TextArea } from "@/components/ui";
import { applyToProject, type ActionState } from "@/lib/project-actions";
import { terms } from "@/lib/sample";

/**
 * 수행자가 지원서를 적는 양식.
 * 눈이 가는 순서: ① 견적 → ② 항목마다 답 → ③ 오른쪽의 공고 금액과 보내기 버튼.
 */
export function ApplyForm({
  projectId,
  title,
  amount,
  period,
  tasks,
}: {
  projectId: string;
  title: string;
  amount: string;
  period: string;
  tasks: { no: number; name: string; how: string }[];
}) {
  const [result, setResult] = useState<ActionState>({ status: "idle", message: "" });
  const [pending, startTransition] = useTransition();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    // 보내고 나면 내 지원과 진행 화면으로 넘어간다. 안 되면 까닭이 돌아온다
    startTransition(async () => setResult(await applyToProject(fd)));
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col items-start gap-6 lg:flex-row">
      <input type="hidden" name="p" value={projectId} />
      <input type="hidden" name="taskNos" value={tasks.map((t) => t.no).join(",")} />

      <div className="flex w-full min-w-0 flex-1 flex-col gap-6">
        <Card className="flex flex-col gap-4">
          <CardTitle>견적</CardTitle>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="견적 금액 (만 원, 부가세 별도)"
              name="amount"
              placeholder="예: 1450"
              hint="숫자만 적습니다. 1450은 1,450만 원입니다."
              required
            />
            <Field label="예상 기간 (일)" name="period" placeholder="예: 60" required />
          </div>
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-[13px] font-medium">
              구분<span className="text-danger"> *</span>
            </legend>
            <div className="flex gap-2 text-sm">
              {["개인", "법인"].map((k, i) => (
                <label
                  key={k}
                  className="flex h-10 cursor-pointer items-center gap-2 rounded-md border border-line px-4 font-medium has-checked:border-teal has-checked:bg-teal-soft has-checked:text-teal"
                >
                  <input type="radio" name="kind" value={k} defaultChecked={i === 0} className="accent-teal" />
                  {k}
                </label>
              ))}
            </div>
          </fieldset>
          <TextArea
            label="비슷한 일을 해 본 경험"
            name="experience"
            rows={3}
            placeholder="어떤 것을 만들었는지 적어 주세요"
          />
        </Card>

        <Card className="flex flex-col gap-5">
          <div>
            <CardTitle>과업 항목별 답</CardTitle>
            <p className="mt-1 text-sm text-muted">
              항목마다 적힌 확인 방법대로 보여 줄 수 있는지 답해 주세요. 처음에는 모두 &ldquo;이대로 가능&rdquo;으로 되어 있습니다.
            </p>
          </div>
          {/* 항목 한 줄에 답 두 가지. 바꾸고 싶다고 고른 항목에서만 이유를 적는 칸이 열린다 */}
          <ul className="flex flex-col divide-y divide-line">
            {tasks.map((t) => (
              <li key={t.no} className="group flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface text-[13px] font-bold text-muted">
                      {t.no}
                    </span>
                    <div className="min-w-0 pt-0.5">
                      <p className="font-medium">{t.name}</p>
                      <p className="mt-0.5 text-[13px] text-muted">
                        <span className="font-bold text-teal">확인 방법</span> {t.how}
                      </p>
                    </div>
                  </div>
                  <fieldset className="flex shrink-0 gap-2 pl-10 text-sm md:pl-0">
                    <legend className="sr-only">{t.name} 확인 방법에 대한 답</legend>
                    <label className="flex h-10 cursor-pointer items-center gap-2 rounded-md border border-line px-3 font-medium has-checked:border-teal has-checked:bg-teal-soft has-checked:text-teal">
                      <input type="radio" name={`answer-${t.no}`} value="ok" defaultChecked className="accent-teal" />
                      이대로 가능
                    </label>
                    <label className="flex h-10 cursor-pointer items-center gap-2 rounded-md border border-line px-3 font-medium has-checked:border-warn has-checked:bg-warn-soft has-checked:text-warn">
                      <input type="radio" name={`answer-${t.no}`} value="change" className="answer-change accent-warn" />
                      바꾸고 싶음
                    </label>
                  </fieldset>
                </div>
                {/* 칸이 카드 밖으로 나가지 않도록 여백은 바깥 틀에 준다 */}
                <div className="hidden pl-10 group-has-[.answer-change:checked]:block">
                  <input
                    aria-label={`${t.name}의 확인 방법을 어떻게 바꾸고 싶은지`}
                    name={`memo-${t.no}`}
                    maxLength={300}
                    placeholder="어떻게 바꾸고 싶은지와 이유를 적어 주세요"
                    className={INPUT_CLS}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="flex w-full flex-col gap-4 lg:sticky lg:top-20 lg:w-[320px] lg:shrink-0">
        {/* 견적을 적을 때 기준이 되는 숫자와 보내기 버튼을 한 카드에 둔다 */}
        <Card className="flex flex-col gap-4">
          <div>
            <p className="text-[13px] text-muted">공고의 예상 금액 (부가세 별도)</p>
            <p className="text-[28px] leading-tight font-bold tracking-[-0.03em]">{amount}</p>
          </div>
          <KV
            rows={[
              ["프로젝트", title],
              ["예상 기간", period],
              ["과업 항목", `${tasks.length}개`],
            ]}
          />
          <SubmitButton pending={pending} pendingLabel="지원서를 보내는 중">
            지원서 보내기
          </SubmitButton>
          {result.status === "error" ? (
            <p role="alert" className="rounded-md bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
              {result.message}
            </p>
          ) : (
            <p className="text-[13px] text-muted">
              보낸 지원서는 매니저가 먼저 읽습니다. 보낸 뒤에는 고칠 수 없습니다. 내 정보에 적은 소개와 기술이 함께 붙으니,
              보내기 전에{" "}
              <a href="/account" target="_blank" rel="noreferrer" className="font-medium text-teal hover:underline">
                내 정보
              </a>
              를 확인해 주세요.
            </p>
          )}
        </Card>
        <Card className="flex flex-col gap-3 text-sm">
          <CardTitle>알아 두기</CardTitle>
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-muted">
            <li>{terms.fee}</li>
            <li>{terms.vat}</li>
            <li>{terms.handover.replace("넘겨받습니다", "넘깁니다")}</li>
          </ul>
          <div className="flex flex-col gap-1.5 rounded-lg bg-surface p-4">
            <div className="flex items-center gap-2">
              <p className="font-medium">개인 수행자 세금</p>
              <Chip kind="line">정하는 중</Chip>
            </div>
            <p className="text-muted">개인은 3.3%를 떼고 지급하는 것으로 생각하고 있습니다.</p>
          </div>
        </Card>
      </div>
    </form>
  );
}
