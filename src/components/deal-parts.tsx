import type { ReactNode } from "react";
import { Card, CardTitle, Chip } from "@/components/ui";
import { daysUntil, fullDay, money, monthDay } from "@/lib/format";
import type { Contract, Extension, Handover, Payment } from "@/lib/projects";

/** 만 원 단위 금액에 비율을 곱한다. 소수 첫째 자리까지 */
function part(manwon: number, percent: number) {
  return Math.round(manwon * percent * 10) / 1000;
}

function manwon(v: number) {
  return `${v.toLocaleString("ko-KR", { maximumFractionDigits: 1 })}만 원`;
}

/** 부가세를 더한 금액(의뢰자가 내는 돈) */
export function withVat(amount: number, vatPercent: number) {
  return manwon(amount + part(amount, vatPercent));
}

/** 수수료를 뺀 금액(수행자가 받는 돈) */
export function afterFee(amount: number, feePercent: number) {
  return manwon(amount - part(amount, feePercent));
}

const PAY_STATE: Record<Payment["status"], { label: string; kind: "neutral" | "warn" | "ok" }> = {
  waiting: { label: "완료 보고 전", kind: "neutral" },
  requested: { label: "의뢰자 확인 중", kind: "warn" },
  approved: { label: "승인함", kind: "ok" },
};

/**
 * 단계별 지급 목록. 단계가 하나면 한 줄만 나온다.
 * 지급은 승인 기록만 남는다. 이 사이트에서 실제 돈은 오가지 않는다.
 */
export function StagePayments({ payments, note }: { payments: Payment[]; note?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-2">
        {payments.map((p) => {
          const s = PAY_STATE[p.status];
          return (
            <li
              key={p.id}
              className={`flex flex-col gap-1 rounded-lg px-4 py-3 text-sm ${
                p.status === "requested" ? "border border-warn/40 bg-warn-soft" : "border border-line"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <span className={p.status === "requested" ? "font-bold" : p.status === "approved" ? "" : "text-muted"}>
                  {payments.length > 1 ? `${p.stageNo}단계 ${p.label}` : p.label} · {money(p.amount)}
                </span>
                <Chip kind={s.kind}>{s.label}</Chip>
              </div>
              {p.status === "requested" && p.dueDate ? (
                <p className="text-[13px] text-muted">확인 기한 {fullDay(p.dueDate)}까지</p>
              ) : p.status === "approved" && p.decidedAt ? (
                <p className="text-[13px] text-muted">{monthDay(p.decidedAt)} 승인</p>
              ) : null}
              {p.revisionCount > 0 ? (
                <p className="text-[13px] text-muted">수정을 요청한 횟수: {p.revisionCount}번</p>
              ) : null}
            </li>
          );
        })}
      </ul>
      {note ? <p className="text-[13px] text-muted">{note}</p> : null}
    </div>
  );
}

/** 납기와 납기가 늘어난 기록 */
export function DueCard({
  contract,
  extensions,
  finished,
  children,
}: {
  contract: Contract;
  extensions: Extension[];
  /** 모든 지급 승인이 끝났는지 */
  finished: boolean;
  children?: ReactNode;
}) {
  const left = contract.dueDate ? daysUntil(contract.dueDate) : null;
  return (
    <Card className="flex flex-col gap-3">
      <CardTitle>납기</CardTitle>
      <div>
        <p className="text-lg font-bold">{contract.dueDate ? fullDay(contract.dueDate) : "정하지 않음"}</p>
        {left !== null && !finished ? (
          <p className={`text-[13px] ${left < 0 ? "font-medium text-warn" : "text-muted"}`}>
            {left > 0 ? `${left}일 남았습니다.` : left === 0 ? "오늘이 납기입니다." : `납기가 ${-left}일 지났습니다.`}
          </p>
        ) : null}
      </div>
      {extensions.length > 0 ? (
        <ul className="flex flex-col gap-1.5 rounded-lg bg-surface p-3 text-[13px]">
          {extensions.map((x) => (
            <li key={x.id}>
              <span className="font-medium">
                {monthDay(x.createdAt)} · {x.days}일 늘어남
              </span>
              <span className="text-muted"> — {x.reason}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[13px] text-muted">의뢰자 확인이 늦어지면 늦은 날수만큼 납기가 늘어납니다.</p>
      )}
      {children}
    </Card>
  );
}

/** 수행자가 넘긴 것의 목록 */
export function HandoverList({ handover }: { handover: Handover }) {
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-2">
        {handover.items.map((it, i) => (
          <li key={i} className="rounded-lg border border-line px-4 py-3 text-sm">
            <p className="font-medium">{it.name}</p>
            <p className="text-muted">{it.how}</p>
          </li>
        ))}
      </ul>
      {handover.note ? <p className="text-sm text-muted">수행자가 남긴 말: {handover.note}</p> : null}
      <p className="text-[13px] text-faint">
        {fullDay(handover.sentAt)}에 넘겼다고 알림
        {handover.receivedAt ? ` · ${fullDay(handover.receivedAt)}에 의뢰자가 받았다고 확인` : " · 의뢰자 확인 전"}
      </p>
    </div>
  );
}
