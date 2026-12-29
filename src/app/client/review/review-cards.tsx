"use client";

import Link from "next/link";
import { useState } from "react";
import { Bar, Card, Chip, Example, btnClass } from "@/components/ui";
import type { TaskItem } from "@/lib/sample";

/** 점검 결과를 한 장씩 넘겨 보는 카드 */
export function ReviewCards({ items }: { items: TaskItem[] }) {
  const [index, setIndex] = useState(0);
  const item = items[index];
  const last = index === items.length - 1;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-4">
        <Bar ratio={(index + 1) / items.length} />
        <p className="shrink-0 text-sm font-medium" aria-live="polite">
          {index + 1} / {items.length}
        </p>
      </div>

      <Card className="flex flex-col gap-5 p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">
            {item.no}. {item.name}
          </h2>
          <div className="flex items-center gap-2">
            {item.result === "pass" ? (
              <Chip kind="ok">확인됨</Chip>
            ) : (
              <Chip kind="warn">확인 필요</Chip>
            )}
            <Example />
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <p className="text-[13px] font-bold text-teal">계약할 때 정한 확인 방법</p>
          <p>{item.how}</p>
        </div>

        <div className="flex flex-col gap-1">
          <p className="text-[13px] font-bold text-teal">매니저가 점검한 결과</p>
          <p>{item.note}</p>
        </div>

        <div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-line bg-surface text-sm text-faint">
          매니저가 점검하며 남긴 화면이 여기에 나옵니다
        </div>
      </Card>

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          className={btnClass("ghost")}
        >
          이전
        </button>
        {last ? (
          <Link href="/client/payment" className={btnClass("primary")}>
            지급 결정으로
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => setIndex((i) => Math.min(items.length - 1, i + 1))}
            className={btnClass("primary")}
          >
            다음
          </button>
        )}
      </div>
    </div>
  );
}
