"use client";

import Link from "next/link";
import { useState } from "react";
import { btnClass } from "@/components/ui";

type Choice = "none" | "approve" | "revise";

/**
 * 지급 승인 또는 수정 요청을 고른다. 지금은 예시 화면이라 실제 지급은 일어나지 않는다.
 * 버튼마다 누르면 어떻게 되는지를 바로 아래에 적어, 누르기 전에 결과를 알 수 있게 한다.
 */
export function Decision({ approveNote, reviseNote }: { approveNote: string; reviseNote: string }) {
  const [choice, setChoice] = useState<Choice>("none");

  if (choice !== "none") {
    return (
      <div role="status" className="flex flex-col gap-3 rounded-lg bg-teal-soft p-5">
        <p className="text-lg font-bold text-teal">
          {choice === "approve" ? "지급 승인을 골랐습니다" : "수정 요청을 골랐습니다"}
        </p>
        <p className="text-sm">예시 화면이라 실제 지급이나 요청은 일어나지 않았습니다.</p>
        <div className="flex flex-wrap gap-2">
          <Link href="/consult" className={btnClass("primary", "sm")}>
            내 프로젝트도 상담 신청하기
          </Link>
          <button type="button" onClick={() => setChoice("none")} className={btnClass("ghost", "sm")}>
            다시 고르기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="flex flex-col gap-2">
        <button type="button" onClick={() => setChoice("approve")} className={btnClass("primary", "md", "w-full")}>
          지급 승인
        </button>
        <p className="text-[13px] text-muted">{approveNote}</p>
      </div>
      <div className="flex flex-col gap-2">
        <button type="button" onClick={() => setChoice("revise")} className={btnClass("outline", "md", "w-full")}>
          수정 요청
        </button>
        <p className="text-[13px] text-muted">{reviseNote}</p>
      </div>
    </div>
  );
}
