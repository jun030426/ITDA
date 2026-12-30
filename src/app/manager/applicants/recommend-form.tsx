"use client";

import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/form-parts";
import { Card, Chip, StatusIcon } from "@/components/ui";
import { recommendApplicants, type ActionState } from "@/lib/project-actions";

export type Candidate = {
  id: string;
  /** 매니저에게는 이메일이 보인다 */
  who: string;
  kind: string;
  amount: string;
  period: string;
  experience: string;
  /** 지원할 때 내 정보에 적혀 있던 소개와 기술 */
  intro: string;
  skills: string[];
  allOk: boolean;
  answer: string;
  changes: { no: number; name: string; memo: string }[];
  status: string;
};

const INITIAL: ActionState = { status: "idle", message: "" };

/**
 * 매니저가 지원서를 읽고 의뢰자에게 추천할 곳을 고른다.
 * 눈이 가는 순서: ① 지원자와 견적 → ② 항목에 대한 답 → ③ 고른 수와 보내기 버튼(화면 아래에 붙어 따라온다).
 */
export function RecommendForm({
  projectId,
  candidates,
  canPick,
}: {
  projectId: string;
  candidates: Candidate[];
  /** 아직 추천을 보내기 전인지 */
  canPick: boolean;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  const [state, action, pending] = useActionState(recommendApplicants, INITIAL);

  function toggle(id: string) {
    setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="p" value={projectId} />
      <ul className="flex flex-col gap-4">
        {candidates.map((c) => {
          const on = picked.includes(c.id);
          return (
            <li key={c.id}>
              <Card className={`flex flex-col gap-4 ${on ? "border-teal bg-teal-soft/40" : ""}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold">{c.who}</h2>
                    <Chip kind="line">{c.kind}</Chip>
                    {canPick ? null : <Chip kind={c.status === "추천함" || c.status === "의뢰자가 계약함" ? "teal" : "neutral"}>{c.status}</Chip>}
                  </div>
                  {canPick ? (
                    <label className="flex cursor-pointer items-center gap-2 rounded-md border border-line bg-white px-3 py-2 text-sm font-medium has-checked:border-teal has-checked:text-teal">
                      <input
                        type="checkbox"
                        name="app"
                        value={c.id}
                        checked={on}
                        onChange={() => toggle(c.id)}
                        className="size-4 accent-teal"
                      />
                      추천에 넣기
                    </label>
                  ) : null}
                </div>

                <dl className="grid gap-4 sm:grid-cols-[160px_120px_1fr]">
                  <div>
                    <dt className="text-[13px] text-muted">견적 금액</dt>
                    <dd className="text-2xl leading-tight font-bold tracking-[-0.02em]">{c.amount}</dd>
                  </div>
                  <div>
                    <dt className="text-[13px] text-muted">예상 기간</dt>
                    <dd className="text-lg font-bold">{c.period}</dd>
                  </div>
                  <div>
                    <dt className="text-[13px] text-muted">비슷한 경험</dt>
                    <dd className="text-sm whitespace-pre-line">{c.experience || "적지 않음"}</dd>
                  </div>
                  <div className="sm:col-span-full">
                    <dt className="text-[13px] text-muted">소개와 기술</dt>
                    <dd className="text-sm whitespace-pre-line">
                      {c.intro || "적지 않음"}
                      {c.skills.length > 0 ? <span className="mt-1 block text-muted">{c.skills.join(" · ")}</span> : null}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-col gap-2 border-t border-line pt-4 text-sm">
                  <p className="flex items-start gap-2">
                    <span className="mt-0.5">
                      <StatusIcon result={c.allOk ? "pass" : "check"} size={20} />
                    </span>
                    <span>{c.answer}</span>
                  </p>
                  {c.changes.length > 0 ? (
                    <ul className="flex flex-col gap-1.5 pl-7 text-muted">
                      {c.changes.map((x) => (
                        <li key={x.no}>
                          <span className="font-medium text-navy">
                            {x.no}. {x.name}
                          </span>{" "}
                          — {x.memo}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </Card>
            </li>
          );
        })}
      </ul>

      {canPick ? (
        <div className="sticky bottom-4 flex flex-col gap-3 rounded-xl border border-line bg-white p-5 shadow-[0_8px_28px_rgba(14,23,48,0.12)] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-bold">
              고른 곳 <span className="text-teal">{picked.length}</span>곳
            </p>
            <p className="text-[13px] text-muted">
              매니저가 2~4곳을 추천합니다. 보내면 모집이 끝나고, 의뢰자가 이 가운데 한 곳과 계약합니다.
            </p>
            {picked.length === 1 ? (
              <p className="mt-1 text-[13px] font-medium text-warn">지금 고른 곳이 2곳보다 적습니다.</p>
            ) : null}
            {picked.length > 4 ? (
              <p className="mt-1 text-[13px] font-medium text-danger">4곳까지 고를 수 있습니다.</p>
            ) : null}
            {state.status === "error" ? (
              <p role="alert" className="mt-1 text-[13px] font-medium text-danger">
                {state.message}
              </p>
            ) : null}
          </div>
          <div className="shrink-0">
            <SubmitButton
              pending={pending}
              pendingLabel="추천을 보내는 중"
              block={false}
              disabled={picked.length < 1 || picked.length > 4}
            >
              의뢰자에게 추천 보내기
            </SubmitButton>
          </div>
        </div>
      ) : (
        <Card tone="gray" className="text-sm text-muted">
          이미 추천을 보낸 프로젝트입니다. 지원서는 읽기만 할 수 있습니다.
        </Card>
      )}
    </form>
  );
}
