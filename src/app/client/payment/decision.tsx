"use client";

import { useState } from "react";
import { btnClass } from "@/components/ui";

type Choice = "none" | "approve" | "revise";

/** 지급 승인 또는 수정 요청을 고른다. 지금은 예시 화면이라 실제 지급은 일어나지 않는다 */
export function Decision() {
  const [choice, setChoice] = useState<Choice>("none");

  if (choice !== "none") {
    return (
      <div role="status" className="flex flex-col gap-3 rounded-lg bg-teal-soft p-5">
        <p className="font-bold text-teal">
          {choice === "approve" ? "지급 승인을 골랐습니다" : "수정 요청을 골랐습니다"}
        </p>
        <p className="text-sm">
          예시 화면이라 실제 지급이나 요청은 일어나지 않았습니다.
        </p>
        <button
          type="button"
          onClick={() => setChoice("none")}
          className={btnClass("ghost", "sm", "self-start")}
        >
          다시 고르기
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <button type="button" onClick={() => setChoice("approve")} className={btnClass("primary")}>
        지급 승인
      </button>
      <button type="button" onClick={() => setChoice("revise")} className={btnClass("outline")}>
        수정 요청
      </button>
    </div>
  );
}
