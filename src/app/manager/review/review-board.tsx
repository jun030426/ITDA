"use client";

import { useState } from "react";
import { Card, Chip, btnClass } from "@/components/ui";
import type { CheckResult, TaskItem } from "@/lib/sample";

type Entry = { result: CheckResult | null; note: string };

/** 매니저가 항목별로 점검하는 화면: 왼쪽 항목 목록, 가운데 점검 입력, 오른쪽 의뢰자에게 보일 모습 */
export function ReviewBoard({ items }: { items: TaskItem[] }) {
  const [selected, setSelected] = useState(0);
  const [entries, setEntries] = useState<Entry[]>(
    // 예시: 앞의 다섯 항목은 이미 점검했고, 나머지는 아직이다
    items.map((t, i) => (i < 5 ? { result: t.result, note: t.note } : { result: null, note: "" })),
  );

  const item = items[selected];
  const entry = entries[selected];
  const doneCount = entries.filter((e) => e.result !== null).length;

  function patch(p: Partial<Entry>) {
    setEntries((prev) => prev.map((e, i) => (i === selected ? { ...e, ...p } : e)));
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[250px_1fr_300px]">
      {/* 항목 목록 */}
      <Card className="flex flex-col gap-3 p-4">
        <p className="px-2 text-[13px] text-muted">
          점검 {doneCount} / {items.length}
        </p>
        <ul className="flex flex-col gap-1">
          {items.map((t, i) => {
            const e = entries[i];
            return (
              <li key={t.no}>
                <button
                  type="button"
                  onClick={() => setSelected(i)}
                  aria-current={i === selected ? "true" : undefined}
                  className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm ${
                    i === selected ? "bg-teal-soft font-medium text-teal" : "hover:bg-surface"
                  }`}
                >
                  <span className="min-w-0 truncate">
                    {t.no}. {t.name}
                  </span>
                  {e.result === "pass" ? (
                    <Chip kind="ok">확인됨</Chip>
                  ) : e.result === "check" ? (
                    <Chip kind="warn">확인 필요</Chip>
                  ) : (
                    <Chip>아직</Chip>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </Card>

      {/* 점검 입력 */}
      <Card className="flex flex-col gap-5">
        <h2 className="text-xl font-bold">
          {item.no}. {item.name}
        </h2>
        <div className="flex flex-col gap-1">
          <p className="text-[13px] font-bold text-teal">계약할 때 정한 확인 방법</p>
          <p>{item.how}</p>
        </div>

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
                  name={`result-${item.no}`}
                  checked={entry.result === value}
                  onChange={() => patch({ result: value })}
                  className="accent-teal"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium">의뢰자에게 전할 말</span>
          <textarea
            rows={3}
            value={entry.note}
            onChange={(e) => patch({ note: e.target.value })}
            placeholder="개발 용어 없이, 해 본 것과 본 것을 적습니다"
            className="w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-sm placeholder:text-faint focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
          />
        </label>

        <div className="flex h-28 items-center justify-center rounded-lg border border-dashed border-line bg-surface text-sm text-faint">
          점검하며 찍은 화면을 올리는 자리 (준비 중)
        </div>

        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setSelected((s) => Math.max(0, s - 1))}
            disabled={selected === 0}
            className={btnClass("ghost")}
          >
            이전 항목
          </button>
          <button
            type="button"
            onClick={() => setSelected((s) => Math.min(items.length - 1, s + 1))}
            disabled={selected === items.length - 1}
            className={btnClass("primary")}
          >
            다음 항목
          </button>
        </div>
      </Card>

      {/* 의뢰자에게 보일 모습 */}
      <Card tone="gray" className="flex flex-col gap-3">
        <p className="text-[13px] font-bold text-muted">의뢰자에게 이렇게 보입니다</p>
        <div className="flex flex-col gap-3 rounded-lg border border-line bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium">
              {item.no}. {item.name}
            </p>
            {entry.result === "pass" ? (
              <Chip kind="ok">확인됨</Chip>
            ) : entry.result === "check" ? (
              <Chip kind="warn">확인 필요</Chip>
            ) : (
              <Chip>아직</Chip>
            )}
          </div>
          <p className="text-[13px] text-muted">확인 방법: {item.how}</p>
          <p className="text-sm">{entry.note || "아직 적지 않았습니다."}</p>
        </div>
        <p className="text-[13px] text-muted">
          모든 항목을 점검하면 의뢰자에게 완료 보고를 보냅니다. 예시 화면이라 저장되지 않습니다.
        </p>
      </Card>
    </div>
  );
}
