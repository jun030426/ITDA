import Link from "next/link";
import { Example, StatusIcon } from "@/components/ui";
import { checkCount, passCount, project, taskItems } from "@/lib/sample";

/**
 * 첫 화면에 보여 주는 "점검 결과" 화면의 축소판.
 * ITDA가 다른 점(항목마다 확인한 뒤 지급)을 글이 아니라 화면으로 먼저 보여 준다.
 * 통째로 누르면 실제 점검 결과 화면(예시)으로 간다.
 */
export function CheckPreview() {
  return (
    <Link
      href="/client/review"
      aria-label="점검 결과 화면 예시 열기"
      className="group block rounded-2xl border border-line bg-white shadow-[0_18px_50px_rgba(14,23,48,0.12)] transition-shadow hover:shadow-[0_22px_60px_rgba(14,23,48,0.18)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
        <div>
          <p className="text-xs text-muted">점검 결과</p>
          <p className="font-bold">{project.name}</p>
        </div>
        <Example />
      </div>

      <div className="flex items-center gap-3 px-5 pt-4">
        <p className="text-sm">
          <span className="text-2xl font-bold text-ok">{passCount}</span>
          <span className="text-muted"> / {taskItems.length}개 확인됨</span>
        </p>
        {checkCount > 0 ? (
          <span className="rounded bg-warn-soft px-2 py-0.5 text-xs font-medium text-warn">
            확인 필요 {checkCount}개
          </span>
        ) : null}
      </div>

      <ul className="flex flex-col px-5 py-3">
        {taskItems.map((t) => (
          <li
            key={t.no}
            className="flex items-center gap-3 border-b border-line py-2.5 text-sm last:border-b-0"
          >
            <StatusIcon result={t.result} size={20} />
            <span className="min-w-0 flex-1 truncate font-medium">{t.name}</span>
            <span className={`shrink-0 text-xs font-medium ${t.result === "pass" ? "text-ok" : "text-warn"}`}>
              {t.result === "pass" ? "확인됨" : "확인 필요"}
            </span>
          </li>
        ))}
      </ul>

      <div className="flex items-center justify-between gap-3 rounded-b-2xl border-t border-line bg-surface px-5 py-4">
        <div>
          <p className="text-xs text-muted">이번에 지급할 금액</p>
          <p className="text-lg font-bold">{project.amount}</p>
        </div>
        <span className="text-sm font-bold text-teal group-hover:underline">
          직접 눌러 보기 →
        </span>
      </div>
    </Link>
  );
}
