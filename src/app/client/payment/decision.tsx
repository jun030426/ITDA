"use client";

import { ActionButton } from "@/components/action-button";
import { decidePayment } from "@/lib/project-actions";

/**
 * 지급 승인 또는 수정 요청을 고른다.
 * 버튼마다 누르면 어떻게 되는지를 바로 아래에 적어, 누르기 전에 결과를 알 수 있게 한다.
 */
export function Decision({
  projectId,
  canRevise,
  approveNote,
  reviseNote,
}: {
  projectId: string;
  /** 확인이 필요한 항목이 있을 때만 수정을 요청할 수 있다 */
  canRevise: boolean;
  approveNote: string;
  reviseNote: string;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="flex flex-col gap-2">
        <ActionButton action={decidePayment} fields={{ p: projectId, decision: "approve" }} pendingLabel="승인하는 중">
          지급 승인
        </ActionButton>
        <p className="text-[13px] text-muted">{approveNote}</p>
      </div>
      <div className="flex flex-col gap-2">
        <ActionButton
          action={decidePayment}
          fields={{ p: projectId, decision: "revise" }}
          pendingLabel="요청하는 중"
          kind="outline"
          disabled={!canRevise}
        >
          수정 요청
        </ActionButton>
        <p className="text-[13px] text-muted">{reviseNote}</p>
      </div>
    </div>
  );
}
