"use client";

import { useState, useTransition, type FormEvent } from "react";
import { ActionButton } from "@/components/action-button";
import { SubmitButton } from "@/components/form-parts";
import { Card, Chip, btnClass } from "@/components/ui";
import { saveCheck, sendReport, type ActionState } from "@/lib/project-actions";
import type { CheckResult, ProjectStatus, WorkTask } from "@/lib/projects";

type Draft = { result: CheckResult | null; note: string };

/** 항목이 지금 어디에 있는지 한마디로 */
function StateChip({ task }: { task: WorkTask }) {
  if (task.state === "done") {
    return task.result === "pass" ? <Chip kind="ok">확인됨</Chip> : <Chip kind="warn">확인 필요</Chip>;
  }
  if (task.state === "checking") return <Chip kind="solid">점검할 차례</Chip>;
  return <Chip>{task.result === "check" ? "수정 중" : "작업 중"}</Chip>;
}

/**
 * 매니저가 항목별로 점검하는 화면: 왼쪽 항목 목록, 가운데 점검 입력, 오른쪽 의뢰자에게 보일 모습.
 * 눈이 가는 순서: ① "점검할 차례" 항목 → ② 확인 방법과 결과 고르기 → ③ 저장 → ④ 다 끝나면 완료 보고.
 */
export function ReviewBoard({
  projectId,
  tasks,
  status,
  dueDate,
  revisionCount,
}: {
  projectId: string;
  tasks: WorkTask[];
  status: ProjectStatus;
  /** 완료 보고를 보낸 뒤 의뢰자의 확인 기한 */
  dueDate: string | null;
  revisionCount: number;
}) {
  // 처음에는 점검할 차례인 항목을 연다
  const first = Math.max(
    0,
    tasks.findIndex((t) => t.state === "checking"),
  );
  const [selected, setSelected] = useState(first);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [result, setResult] = useState<ActionState>({ status: "idle", message: "" });
  const [pending, startTransition] = useTransition();

  const task = tasks[selected];
  const draft: Draft = drafts[task.id] ?? { result: task.state === "done" ? task.result : null, note: task.note };
  const doneCount = tasks.filter((t) => t.state === "done").length;
  const allDone = doneCount === tasks.length;
  const editable = status === "in_progress" && (task.state === "checking" || task.state === "done");

  function patch(p: Partial<Draft>) {
    setDrafts((prev) => ({ ...prev, [task.id]: { ...draft, ...p } }));
    setResult({ status: "idle", message: "" });
  }

  function select(i: number) {
    setSelected(i);
    setResult({ status: "idle", message: "" });
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData();
    fd.set("task", task.id);
    fd.set("result", draft.result ?? "");
    fd.set("note", draft.note);
    startTransition(async () => {
      const r = await saveCheck(fd);
      setResult(r);
      if (r.status === "done") {
        // 다음에 점검할 항목이 있으면 그리로 넘어간다
        const next = tasks.findIndex((t, i) => i !== selected && t.state === "checking");
        if (next >= 0) setSelected(next);
      }
    });
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[260px_1fr_300px]">
      {/* 항목 목록 */}
      <Card className="flex flex-col gap-3 p-4">
        <p className="px-2 text-[13px] text-muted">
          점검 끝 {doneCount} / {tasks.length}
        </p>
        <ul className="flex flex-col gap-1">
          {tasks.map((t, i) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => select(i)}
                aria-current={i === selected ? "true" : undefined}
                className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm ${
                  i === selected ? "bg-teal-soft font-medium text-teal" : "hover:bg-surface"
                }`}
              >
                <span className="min-w-0 truncate">
                  {t.no}. {t.name}
                </span>
                <StateChip task={t} />
              </button>
            </li>
          ))}
        </ul>
      </Card>

      {/* 점검 입력 */}
      <Card>
        <form onSubmit={onSubmit} className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold">
              {task.no}. {task.name}
            </h2>
            <StateChip task={task} />
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-[13px] font-bold text-teal">계약할 때 정한 확인 방법</p>
            <p>{task.how}</p>
          </div>

          {editable ? (
            <>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1.5 text-[13px] font-medium">점검 결과</legend>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      ["pass", "확인됨"],
                      ["check", "확인 필요"],
                    ] as const
                  ).map(([value, label]) => (
                    <label
                      key={value}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border border-line px-4 py-3 text-sm has-checked:border-teal has-checked:bg-teal-soft"
                    >
                      <input
                        type="radio"
                        name={`result-${task.id}`}
                        checked={draft.result === value}
                        onChange={() => patch({ result: value })}
                        className="accent-teal"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium">
                  의뢰자에게 전할 말
                  {draft.result === "check" ? <span className="text-danger"> *</span> : null}
                </span>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={draft.note}
                  onChange={(e) => patch({ note: e.target.value })}
                  placeholder="개발 용어 없이, 해 본 것과 본 것을 적습니다"
                  className="w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-sm placeholder:text-faint focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
                />
                <span className="text-xs text-muted">확인 필요로 적을 때는 꼭 적어야 합니다.</span>
              </label>
            </>
          ) : (
            <p className="rounded-lg bg-surface px-4 py-3 text-sm text-muted">
              {status !== "in_progress"
                ? task.note
                  ? `의뢰자에게 전한 말: ${task.note}`
                  : "의뢰자에게 따로 전한 말이 없습니다."
                : task.result === "check"
                  ? `의뢰자가 수정을 요청해 수행자가 다시 작업하고 있습니다. 앞서 전한 말: ${task.note}`
                  : "수행자가 아직 작업하고 있습니다. 수행자가 확인을 요청하면 점검할 수 있습니다."}
            </p>
          )}

          {result.status !== "idle" ? (
            <p
              role={result.status === "error" ? "alert" : "status"}
              className={`rounded-md px-3.5 py-2.5 text-sm ${
                result.status === "error" ? "bg-danger-soft text-danger" : "bg-ok-soft text-ok"
              }`}
            >
              {result.message}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => select(Math.max(0, selected - 1))}
                disabled={selected === 0}
                className={btnClass("ghost", "sm")}
              >
                이전 항목
              </button>
              <button
                type="button"
                onClick={() => select(Math.min(tasks.length - 1, selected + 1))}
                disabled={selected === tasks.length - 1}
                className={btnClass("ghost", "sm")}
              >
                다음 항목
              </button>
            </div>
            {editable ? (
              <SubmitButton pending={pending} pendingLabel="저장하는 중" block={false} disabled={draft.result === null}>
                {task.state === "done" ? "점검 결과 고쳐 저장하기" : "점검 결과 저장하기"}
              </SubmitButton>
            ) : null}
          </div>
        </form>
      </Card>

      {/* 의뢰자에게 보일 모습과 완료 보고 */}
      <div className="flex flex-col gap-4">
        <Card tone="gray" className="flex flex-col gap-3">
          <p className="text-[13px] font-bold text-muted">의뢰자에게 이렇게 보입니다</p>
          <div className="flex flex-col gap-3 rounded-lg border border-line bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">
                {task.no}. {task.name}
              </p>
              {draft.result === "pass" ? (
                <Chip kind="ok">확인됨</Chip>
              ) : draft.result === "check" ? (
                <Chip kind="warn">확인 필요</Chip>
              ) : (
                <Chip>아직</Chip>
              )}
            </div>
            <p className="text-[13px] text-muted">확인 방법: {task.how}</p>
            <p className="text-sm">{draft.note || "아직 적지 않았습니다."}</p>
          </div>
        </Card>

        <Card className="flex flex-col gap-3">
          <p className="font-bold">완료 보고</p>
          {status === "in_progress" ? (
            <>
              <p className="text-sm text-muted">
                {allDone
                  ? "모든 항목의 점검이 끝났습니다. 보내면 의뢰자가 결과를 보고 지급을 결정합니다. 의뢰자의 확인 기한은 10일입니다."
                  : `모든 항목을 점검하면 의뢰자에게 완료 보고를 보낼 수 있습니다. 남은 항목 ${tasks.length - doneCount}개.`}
              </p>
              {revisionCount > 0 ? (
                <p className="text-[13px] text-muted">의뢰자가 수정을 요청한 횟수: {revisionCount}번</p>
              ) : null}
              <ActionButton
                action={sendReport}
                fields={{ p: projectId }}
                pendingLabel="보고를 보내는 중"
                disabled={!allDone}
              >
                의뢰자에게 완료 보고 보내기
              </ActionButton>
            </>
          ) : status === "reported" ? (
            <p className="text-sm text-muted">
              완료 보고를 보냈습니다. 의뢰자가 {dueDate ?? "기한 안"}까지 지급을 승인하거나 수정을 요청합니다.
            </p>
          ) : (
            <p className="text-sm text-muted">의뢰자가 지급을 승인했습니다. 이 프로젝트는 끝났습니다.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
