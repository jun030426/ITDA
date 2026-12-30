"use client";

import { ActionForm } from "@/components/action-form";
import { INPUT_CLS } from "@/components/ui";
import { extendDeadline } from "@/lib/project-actions";

/** 매니저가 의뢰자 쪽 사정으로 늦어진 날수만큼 납기를 늘린다 */
export function ExtendForm({ projectId }: { projectId: string }) {
  return (
    <ActionForm
      action={extendDeadline}
      fields={{ p: projectId }}
      submitLabel="납기 늘리기"
      pendingLabel="저장하는 중"
      kind="outline"
      size="sm"
      className="flex flex-col gap-2.5 border-t border-line pt-3"
    >
      <p className="text-[13px] font-medium">납기 늘리기</p>
      <div className="grid grid-cols-[88px_1fr] gap-2">
        <input
          aria-label="늘릴 날수"
          name="days"
          inputMode="numeric"
          placeholder="날수"
          maxLength={3}
          className={INPUT_CLS}
        />
        <input aria-label="늘리는 까닭" name="reason" maxLength={300} placeholder="까닭 (예: 의뢰자 자료 전달이 3일 늦음)" className={INPUT_CLS} />
      </div>
      <p className="text-xs text-muted">의뢰자 쪽 사정으로 늦어진 날수만 늘립니다. 의뢰자와 수행자에게 알림이 갑니다.</p>
    </ActionForm>
  );
}
