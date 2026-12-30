"use client";

import { ActionForm } from "@/components/action-form";
import { INPUT_CLS } from "@/components/ui";
import { sendHandover } from "@/lib/project-actions";
import type { Handover } from "@/lib/projects";

const DEFAULT_ITEMS = ["소스코드", "계정"];
const ROWS = 5;

/**
 * 수행자가 마지막 지급 승인 뒤에 넘긴 것을 적는 양식.
 * 넘긴 것과 넘긴 방법만 적는다. 비밀번호 같은 값은 여기에 적지 않는다.
 */
export function HandoverForm({ projectId, handover }: { projectId: string; handover: Handover | null }) {
  const rows = Array.from({ length: ROWS }, (_, i) => ({
    name: handover ? (handover.items[i]?.name ?? "") : (DEFAULT_ITEMS[i] ?? ""),
    how: handover?.items[i]?.how ?? "",
  }));
  return (
    <ActionForm
      action={sendHandover}
      fields={{ p: projectId }}
      submitLabel={handover ? "고쳐서 다시 알리기" : "넘겼다고 알리기"}
      pendingLabel="저장하는 중"
    >
      <ul className="flex flex-col gap-2.5">
        {rows.map((r, i) => (
          <li key={i} className="grid gap-2 sm:grid-cols-[180px_1fr]">
            <input
              aria-label={`${i + 1}번째 넘긴 것`}
              name={`item-name-${i}`}
              defaultValue={r.name}
              maxLength={80}
              placeholder="넘긴 것 (예: 도메인 계정)"
              className={INPUT_CLS}
            />
            <input
              aria-label={`${i + 1}번째를 어떻게 넘겼는지`}
              name={`item-how-${i}`}
              defaultValue={r.how}
              maxLength={300}
              placeholder="어떻게 넘겼는지 (예: 저장소 주인을 의뢰자 계정으로 바꿈)"
              className={INPUT_CLS}
            />
          </li>
        ))}
      </ul>
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-medium">의뢰자에게 남길 말</span>
        <textarea name="note" rows={2} maxLength={500} defaultValue={handover?.note ?? ""} className={INPUT_CLS} />
      </label>
      <p className="text-[13px] text-muted">
        비밀번호는 여기에 적지 마세요. 넘긴 것과 넘긴 방법만 적습니다. 빈 줄은 저장하지 않습니다.
      </p>
    </ActionForm>
  );
}
