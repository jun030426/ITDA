"use client";

import { ActionForm } from "@/components/action-form";
import { INPUT_CLS } from "@/components/ui";
import { handleConsultation } from "@/lib/project-actions";
import { CONSULT_STATUS_NAME, type ConsultStatus } from "@/lib/labels";

const ORDER: ConsultStatus[] = ["new", "contacted", "registered", "closed"];

/** 상담 신청 한 건의 상태와 메모를 적는다 */
export function HandleForm({ id, status, memo }: { id: string; status: ConsultStatus; memo: string }) {
  return (
    <ActionForm
      action={handleConsultation}
      fields={{ id }}
      submitLabel="저장하기"
      pendingLabel="저장하는 중"
      kind="outline"
      size="sm"
      className="flex flex-col gap-2.5"
    >
      <div className="grid gap-2.5 sm:grid-cols-[160px_1fr]">
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium">상태</span>
          <select name="status" defaultValue={status} className={INPUT_CLS}>
            {ORDER.map((s) => (
              <option key={s} value={s}>
                {CONSULT_STATUS_NAME[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium">매니저 메모</span>
          <textarea
            name="memo"
            rows={2}
            maxLength={1000}
            defaultValue={memo}
            placeholder="연락한 날, 나눈 이야기, 다음에 할 일"
            className={INPUT_CLS}
          />
        </label>
      </div>
    </ActionForm>
  );
}
