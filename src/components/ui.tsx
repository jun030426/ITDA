import Link from "next/link";
import type { ReactNode } from "react";

/* ---------- 버튼 ---------- */

type BtnKind = "primary" | "inverse" | "outline" | "ghost";
type BtnSize = "md" | "sm";

const BTN_BASE =
  "inline-flex items-center justify-center rounded-[10px] font-bold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal disabled:opacity-60";
const BTN_KIND: Record<BtnKind, string> = {
  // 흰 바탕에서는 진한 청록에 흰 글씨로 버튼을 분명하게 한다
  primary: "bg-teal text-white hover:bg-teal-dark",
  // 어두운 바탕(위쪽 메뉴, 첫 화면) 위의 버튼. 밝은 청록이라야 눈에 띈다
  inverse: "bg-teal-inv text-ink hover:bg-[#6dd3d0]",
  outline: "border border-teal bg-white text-teal hover:bg-teal-soft",
  ghost: "border border-line bg-white text-navy hover:bg-surface",
};
const BTN_SIZE: Record<BtnSize, string> = {
  md: "h-12 px-6 text-[15px]",
  sm: "h-9 px-3.5 text-[13px]",
};

export function btnClass(
  kind: BtnKind = "primary",
  size: BtnSize = "md",
  extra = "",
) {
  return `${BTN_BASE} ${BTN_KIND[kind]} ${BTN_SIZE[size]} ${extra}`;
}

export function Btn({
  href,
  kind = "primary",
  size = "md",
  className = "",
  children,
  type = "button",
  disabled,
}: {
  href?: string;
  kind?: BtnKind;
  size?: BtnSize;
  className?: string;
  children: ReactNode;
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  const cls = btnClass(kind, size, className);
  if (href) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} className={cls} disabled={disabled}>
      {children}
    </button>
  );
}

/* ---------- 칩 ---------- */

type ChipKind = "neutral" | "teal" | "ok" | "warn" | "danger" | "line" | "solid";

const CHIP_KIND: Record<ChipKind, string> = {
  neutral: "bg-surface text-muted",
  teal: "bg-teal-soft text-teal",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  danger: "bg-danger-soft text-danger",
  line: "border border-line bg-white text-muted",
  solid: "bg-teal text-white",
};

export function Chip({
  kind = "neutral",
  children,
}: {
  kind?: ChipKind;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium whitespace-nowrap ${CHIP_KIND[kind]}`}
    >
      {children}
    </span>
  );
}

/** 화면에 나온 내용이 예시라는 것을 알리는 칩 */
export function Example() {
  return <Chip kind="line">예시</Chip>;
}

/* ---------- 점검 결과 표시 ---------- */

/** 항목 점검 결과를 색과 모양으로 함께 알리는 동그라미. 확인됨은 초록 체크, 확인 필요는 주황 느낌표 */
export function StatusIcon({
  result,
  size = 22,
}: {
  result: "pass" | "check";
  size?: number;
}) {
  const pass = result === "pass";
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full text-white ${pass ? "bg-ok" : "bg-warn"}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 16 16" width={size * 0.62} height={size * 0.62} fill="none">
        {pass ? (
          <path d="M3.5 8.4l3 3 6-6.6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path d="M8 3.4v5.4M8 12v.4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        )}
      </svg>
    </span>
  );
}

/* ---------- 틀 ---------- */

export function Container({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mx-auto w-full max-w-[1120px] px-5 ${className}`}>
      {children}
    </div>
  );
}

/** 화면 본문. 맨 위에는 PageTitle(어두운 제목 띠)이 온다 */
export function PageBody({ children }: { children: ReactNode }) {
  return (
    <Container className="flex flex-col gap-6 pb-12 sm:pb-14">
      {children}
    </Container>
  );
}

/**
 * 화면 맨 위의 어두운 제목 띠. 첫 화면과 같은 바탕에 제목을 둔다.
 * 띠가 높으면 정작 눌러야 할 것이 화면 아래로 밀리므로 낮게 둔다.
 */
export function PageTitle({
  title,
  sub,
  right,
}: {
  title: ReactNode;
  sub?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="page-band flex flex-wrap items-end justify-between gap-4 py-7 sm:py-9">
      <div>
        <h1 className="text-[clamp(28px,3.4vw,40px)] leading-[1.15] font-extrabold tracking-[-0.035em]">
          {title}
        </h1>
        {sub ? <p className="mt-2 max-w-[40em] text-base text-mist">{sub}</p> : null}
      </div>
      {right}
    </div>
  );
}

/**
 * 카드 한 장만 있는 화면(로그인, 회원가입, 완료 보고)의 틀.
 * 첫 화면과 같은 어두운 바탕 가운데에 카드를 둔다.
 */
export function CardStage({ children }: { children: ReactNode }) {
  return (
    <div className="page-band flex min-h-[calc(100dvh-4rem)] items-start justify-center px-5 py-14">
      {children}
    </div>
  );
}

export function Card({
  children,
  className = "",
  tone = "white",
}: {
  children: ReactNode;
  className?: string;
  tone?: "white" | "teal" | "gray";
}) {
  const toneCls =
    tone === "teal"
      ? "bg-teal-soft"
      : tone === "gray"
        ? "border border-line bg-surface"
        : "border border-line bg-white";
  return (
    <div className={`rounded-xl p-6 text-navy ${toneCls} ${className}`}>{children}</div>
  );
}

export function CardTitle({ children }: { children: ReactNode }) {
  return <h2 className="text-lg font-bold">{children}</h2>;
}

export function Divider() {
  return <hr className="border-line" />;
}

/* ---------- 단계 표시 ---------- */

export function Steps({ labels, current }: { labels: string[]; current: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
      {labels.map((label, i) => {
        const reached = i <= current;
        return (
          <li key={label} className="flex items-center gap-3">
            {i > 0 ? (
              <span
                aria-hidden
                className={`h-0.5 w-8 ${reached ? "bg-teal" : "bg-line"}`}
              />
            ) : null}
            <span
              className={`flex items-center gap-2 ${
                i === current
                  ? "font-bold text-navy"
                  : reached
                    ? "text-navy"
                    : "text-faint"
              }`}
              aria-current={i === current ? "step" : undefined}
            >
              <span
                className={`flex size-7 items-center justify-center rounded-full text-[13px] font-bold ${
                  reached
                    ? "bg-teal text-white"
                    : "border border-line bg-white text-faint"
                }`}
              >
                {i + 1}
              </span>
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- 과업 항목 목록 ---------- */

export type TaskRow = {
  no: number;
  name: ReactNode;
  /** 이름 아래의 작은 글(확인 방법 등) */
  sub?: ReactNode;
  /** 오른쪽에 두는 상태나 버튼 */
  right?: ReactNode;
};

/**
 * 과업 항목을 번호와 함께 한 줄씩 보여 준다.
 * 표와 달리 좁은 화면에서도 가로로 밀리지 않고, 눈이 번호 → 이름 → 오른쪽 상태 순으로 간다.
 */
export function TaskList({ items }: { items: TaskRow[] }) {
  return (
    <ol className="flex flex-col divide-y divide-line">
      {items.map((t) => (
        <li
          key={t.no}
          id={`item-${t.no}`}
          className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
        >
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface font-mono text-[12px] font-bold text-muted">
              {t.no}
            </span>
            <div className="min-w-0 pt-0.5">
              <p className="font-medium">{t.name}</p>
              {t.sub ? <p className="mt-0.5 text-[13px] text-muted">{t.sub}</p> : null}
            </div>
          </div>
          {t.right ? <div className="flex shrink-0 items-center gap-2 pl-10 sm:pl-0">{t.right}</div> : null}
        </li>
      ))}
    </ol>
  );
}

/* ---------- 다음 할 일 ---------- */

/** 지금 해야 할 일 하나를 화면 맨 위에서 알린다. 버튼은 하나만 둔다 */
export function NextStep({
  label = "다음 할 일",
  title,
  body,
  action,
}: {
  label?: string;
  title: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-teal/25 bg-teal-soft p-6 text-navy sm:flex-row sm:items-center">
      <div>
        <p className="text-[13px] font-bold text-teal">{label}</p>
        <p className="mt-0.5 text-xl font-bold">{title}</p>
        {body ? <p className="mt-0.5 text-sm text-muted">{body}</p> : null}
      </div>
      {action}
    </div>
  );
}

/* ---------- 이름: 값 ---------- */

export function KV({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="flex flex-col gap-2.5 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4">
          <dt className="shrink-0 text-muted">{k}</dt>
          <dd className="text-right font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ---------- 표 ---------- */

export function Table({
  head,
  rows,
  widths,
}: {
  head: string[];
  rows: ReactNode[][];
  widths?: string[];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-sm">
        <thead>
          <tr>
            {head.map((h, i) => (
              <th
                key={h}
                scope="col"
                className={`border-b border-line bg-surface px-3.5 py-2.5 text-left text-[13px] font-bold text-muted ${widths?.[i] ?? ""}`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri}>
              {r.map((c, ci) => (
                <td
                  key={ci}
                  className="border-b border-line px-3.5 py-3 align-top"
                >
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- 입력 칸 ---------- */

// 휴대폰에서 글자가 16px보다 작으면 입력할 때 화면이 확대되므로 좁은 화면에서는 16px로 둔다
export const INPUT_CLS =
  "w-full rounded-md border border-line bg-white px-3.5 py-2.5 text-base text-navy sm:text-sm placeholder:text-faint focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20";

export function Field({
  label,
  name,
  placeholder,
  type = "text",
  required,
  defaultValue,
  autoComplete,
  hint,
}: {
  label: string;
  name: string;
  placeholder?: string;
  type?: string;
  required?: boolean;
  defaultValue?: string;
  autoComplete?: string;
  hint?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium">
        {label}
        {required ? <span className="text-danger"> *</span> : null}
      </span>
      <input
        className={INPUT_CLS}
        name={name}
        type={type}
        placeholder={placeholder}
        required={required}
        defaultValue={defaultValue}
        autoComplete={autoComplete}
      />
      {hint ? <span className="text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

export function TextArea({
  label,
  name,
  placeholder,
  required,
  rows = 5,
  defaultValue,
}: {
  label: string;
  name: string;
  placeholder?: string;
  required?: boolean;
  rows?: number;
  defaultValue?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium">
        {label}
        {required ? <span className="text-danger"> *</span> : null}
      </span>
      <textarea
        className={INPUT_CLS}
        name={name}
        placeholder={placeholder}
        required={required}
        rows={rows}
        defaultValue={defaultValue}
      />
    </label>
  );
}

export function Check({
  label,
  name,
  required,
  defaultChecked,
}: {
  label: ReactNode;
  name: string;
  required?: boolean;
  defaultChecked?: boolean;
}) {
  return (
    <label className="flex items-start gap-2 text-sm">
      <input
        type="checkbox"
        name={name}
        required={required}
        defaultChecked={defaultChecked}
        className="mt-1 size-4 accent-teal"
      />
      <span>{label}</span>
    </label>
  );
}

/* ---------- 진행 막대 ---------- */

export function Bar({ ratio }: { ratio: number }) {
  const pct = Math.round(Math.min(1, Math.max(0, ratio)) * 100);
  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-line"
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="h-full rounded-full bg-teal" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** 번호가 붙은 안내 줄 */
export function NumberedList({ items }: { items: ReactNode[] }) {
  return (
    <ol className="flex flex-col gap-3 text-sm">
      {items.map((it, i) => (
        <li key={i} className="flex items-start gap-2.5">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-teal text-xs font-bold text-white">
            {i + 1}
          </span>
          <span>{it}</span>
        </li>
      ))}
    </ol>
  );
}
