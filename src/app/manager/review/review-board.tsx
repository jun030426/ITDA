"use client";

import { useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { ActionButton } from "@/components/action-button";
import { Spinner, SubmitButton } from "@/components/form-parts";
import { Card, Chip, btnClass } from "@/components/ui";
import { fullDay } from "@/lib/format";
import { removeCheckFile, saveCheck, sendReport, uploadCheckFile, type ActionState } from "@/lib/project-actions";
import type { CheckResult, Payment, ProjectStatus, WorkTask } from "@/lib/projects";

type Draft = { result: CheckResult | null; note: string };

const IDLE: ActionState = { status: "idle", message: "" };
const SHOT_MAX = 3 * 1024 * 1024;

/** 항목이 지금 어디에 있는지 한마디로 */
function StateChip({ task }: { task: WorkTask }) {
  if (task.state === "done") {
    return task.result === "pass" ? <Chip kind="ok">확인됨</Chip> : <Chip kind="warn">확인 필요</Chip>;
  }
  if (task.state === "checking") return <Chip kind="solid">점검할 차례</Chip>;
  return <Chip>{task.result === "check" ? "수정 중" : "작업 중"}</Chip>;
}

function Message({ state }: { state: ActionState }) {
  if (state.status === "idle") return null;
  return (
    <p
      role={state.status === "error" ? "alert" : "status"}
      className={`rounded-md px-3.5 py-2.5 text-sm ${
        state.status === "error" ? "bg-danger-soft text-danger" : "bg-ok-soft text-ok"
      }`}
    >
      {state.message}
    </p>
  );
}

/**
 * 매니저가 항목별로 점검하는 화면: 왼쪽 항목 목록, 가운데 점검 입력, 오른쪽 의뢰자에게 보일 모습.
 * 눈이 가는 순서: ① "점검할 차례" 항목 → ② 확인 방법과 결과 고르기 → ③ 저장 → ④ 단계의 항목이 다 끝나면 완료 보고.
 */
export function ReviewBoard({
  projectId,
  tasks,
  status,
  payments,
  shotUrls,
}: {
  projectId: string;
  tasks: WorkTask[];
  status: ProjectStatus;
  /** 지급 단계마다 한 줄. 단계를 나누지 않았으면 한 줄 */
  payments: Payment[];
  /** 올린 점검 화면을 볼 수 있는 주소(저장소 안의 자리 → 주소) */
  shotUrls: Record<string, string>;
}) {
  const many = payments.length > 1;
  const payOf = (t: WorkTask) => payments.find((p) => p.stageNo === t.stageNo);
  /** 아직 완료 보고를 보내지 않은 단계의 항목만 점검하거나 고칠 수 있다 */
  const open = (t: WorkTask) =>
    (status === "in_progress" || status === "reported") && payOf(t)?.status === "waiting";

  // 처음에는 점검할 차례인 항목을 연다
  const first = Math.max(
    0,
    tasks.findIndex((t) => t.state === "checking"),
  );
  const [selected, setSelected] = useState(first);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [result, setResult] = useState<ActionState>(IDLE);
  const [pending, startTransition] = useTransition();
  const [shotState, setShotState] = useState<ActionState>(IDLE);
  const [shotPending, startShot] = useTransition();

  const task = tasks[selected];
  const draft: Draft = drafts[task.id] ?? { result: task.state === "done" ? task.result : null, note: task.note };
  const doneCount = tasks.filter((t) => t.state === "done").length;
  const editable = open(task) && (task.state === "checking" || task.state === "done");
  const taskPay = payOf(task);

  // 다음에 완료 보고를 보낼 단계와 그 단계의 항목
  const requested = payments.find((p) => p.status === "requested");
  const next = payments.find((p) => p.status === "waiting");
  const nextTasks = next ? tasks.filter((t) => t.stageNo === next.stageNo) : [];
  const nextLeft = nextTasks.filter((t) => t.state !== "done").length;
  const nextName = next ? (many ? `${next.stageNo}단계(${next.label})` : "모든 항목") : "";

  function patch(p: Partial<Draft>) {
    setDrafts((prev) => ({ ...prev, [task.id]: { ...draft, ...p } }));
    setResult(IDLE);
  }

  function select(i: number) {
    setSelected(i);
    setResult(IDLE);
    setShotState(IDLE);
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
        const following = tasks.findIndex((t, i) => i !== selected && t.state === "checking");
        if (following >= 0) setSelected(following);
      }
    });
  }

  function onFile(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > SHOT_MAX) {
      setShotState({ status: "error", message: "그림은 한 장에 3MB까지 올릴 수 있습니다." });
      input.value = "";
      return;
    }
    const fd = new FormData();
    fd.set("task", task.id);
    fd.set("file", file);
    startShot(async () => {
      setShotState(await uploadCheckFile(fd));
      input.value = "";
    });
  }

  function removeShot(id: string) {
    const fd = new FormData();
    fd.set("file", id);
    startShot(async () => {
      setShotState(await removeCheckFile(fd));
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
              {many && (i === 0 || tasks[i - 1].stageNo !== t.stageNo) ? (
                <p className="px-2.5 pt-2 pb-1 text-xs font-bold text-faint">
                  {t.stageNo}단계 {payOf(t)?.label}
                </p>
              ) : null}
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
      <Card className="flex flex-col gap-5">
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
              {taskPay?.status === "approved"
                ? `의뢰자가 이 ${many ? "단계의 " : ""}지급을 승인했습니다. ${task.note ? `의뢰자에게 전한 말: ${task.note}` : "의뢰자에게 따로 전한 말이 없습니다."}`
                : taskPay?.status === "requested"
                  ? `완료 보고를 보내 의뢰자가 확인하고 있습니다. ${task.note ? `의뢰자에게 전한 말: ${task.note}` : "의뢰자에게 따로 전한 말이 없습니다."}`
                  : task.result === "check"
                    ? `의뢰자가 수정을 요청해 수행자가 다시 작업하고 있습니다. 앞서 전한 말: ${task.note}`
                    : "수행자가 아직 작업하고 있습니다. 수행자가 확인을 요청하면 점검할 수 있습니다."}
            </p>
          )}

          <Message state={result} />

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

        {/* 점검하며 본 화면 */}
        <div className="flex flex-col gap-3 border-t border-line pt-5">
          <div>
            <p className="text-[13px] font-bold text-teal">점검하며 본 화면</p>
            <p className="mt-0.5 text-[13px] text-muted">
              확인 방법대로 해 본 화면을 그림으로 올립니다. 의뢰자가 점검 결과에서 그대로 봅니다. 한 항목에 5장, 한 장에
              3MB까지.
            </p>
          </div>
          {task.files.length > 0 ? (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {task.files.map((f, i) => (
                <li key={f.id} className="flex flex-col gap-1.5">
                  {shotUrls[f.path] ? (
                    <a
                      href={shotUrls[f.path]}
                      target="_blank"
                      rel="noreferrer"
                      className="block overflow-hidden rounded-lg border border-line"
                    >
                      {/* 저장소가 잠깐만 열어 주는 주소라 그림을 그대로 싣는다 */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={shotUrls[f.path]}
                        alt={`${task.no}번 항목 점검 화면 ${i + 1}`}
                        className="aspect-[4/3] w-full object-cover"
                      />
                    </a>
                  ) : (
                    <div className="flex aspect-[4/3] items-center justify-center rounded-lg border border-line bg-surface text-xs text-muted">
                      새로 고치면 보입니다
                    </div>
                  )}
                  {editable ? (
                    <button
                      type="button"
                      onClick={() => removeShot(f.id)}
                      disabled={shotPending}
                      className="self-start text-[13px] text-muted hover:text-danger disabled:opacity-40"
                    >
                      지우기
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">아직 올린 화면이 없습니다.</p>
          )}
          {editable ? (
            <label
              className={btnClass(
                "outline",
                "sm",
                `gap-2 self-start ${shotPending || task.files.length >= 5 ? "pointer-events-none opacity-60" : "cursor-pointer"}`,
              )}
              aria-busy={shotPending || undefined}
            >
              {shotPending ? <Spinner /> : null}
              <span aria-live="polite">{shotPending ? "처리하는 중" : "화면 그림 올리기"}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={onFile}
                disabled={shotPending || task.files.length >= 5}
                className="sr-only"
              />
            </label>
          ) : null}
          <Message state={shotState} />
        </div>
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
            <p className="text-[13px] text-muted">
              {task.files.length > 0 ? `점검 화면 ${task.files.length}장이 함께 보입니다.` : "점검 화면은 올리지 않았습니다."}
            </p>
          </div>
        </Card>

        <Card className="flex flex-col gap-3">
          <p className="font-bold">완료 보고</p>
          {status === "in_progress" && next ? (
            <>
              <p className="text-sm text-muted">
                {nextLeft === 0
                  ? `${nextName}의 점검이 끝났습니다. 보내면 의뢰자가 결과를 보고 지급을 결정합니다. 의뢰자의 확인 기한은 10일입니다.`
                  : `${many ? `${nextName}의 항목을` : "모든 항목을"} 점검하면 의뢰자에게 완료 보고를 보낼 수 있습니다. 남은 항목 ${nextLeft}개.`}
              </p>
              {next.revisionCount > 0 ? (
                <p className="text-[13px] text-muted">의뢰자가 수정을 요청한 횟수: {next.revisionCount}번</p>
              ) : null}
              <ActionButton
                action={sendReport}
                fields={{ p: projectId }}
                pendingLabel="보고를 보내는 중"
                disabled={nextLeft > 0}
              >
                {many ? `${next.stageNo}단계 완료 보고 보내기` : "의뢰자에게 완료 보고 보내기"}
              </ActionButton>
            </>
          ) : status === "reported" ? (
            <p className="text-sm text-muted">
              {many && requested ? `${requested.stageNo}단계(${requested.label}) ` : ""}완료 보고를 보냈습니다. 의뢰자가{" "}
              {requested?.dueDate ? fullDay(requested.dueDate) : "기한 안"}까지 지급을 승인하거나 수정을 요청합니다.
              {next ? " 그동안에도 다음 단계의 항목은 점검할 수 있습니다." : ""}
            </p>
          ) : (
            <p className="text-sm text-muted">의뢰자가 지급을 모두 승인했습니다.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
