"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Card, StatusIcon, btnClass } from "@/components/ui";

export type ReviewItem = {
  no: number;
  name: string;
  /** 계약할 때 정한 확인 방법 */
  how: string;
  result: "pass" | "check";
  /** 매니저가 의뢰자에게 남긴 말 */
  note: string;
  /** 매니저가 점검하며 남긴 화면의 주소. 예시 화면에서는 넣지 않는다 */
  shots?: string[];
};

/**
 * 점검 결과 화면.
 * 눈이 가는 순서: ① 몇 개가 확인됐는지(왼쪽 위 숫자) → ② 항목 목록의 색 → ③ 고른 항목의 결과 → ④ 지급 결정 버튼.
 * 왼쪽 목록에서 전체를 한눈에 보고, 오른쪽에서 한 항목씩 자세히 본다.
 */
export function ReviewCards({
  items,
  amount,
  actionHref,
  actionLabel,
}: {
  items: ReviewItem[];
  amount: string;
  /** 목록 아래 버튼이 가는 곳. 실제 프로젝트에서는 지급 결정 화면이다 */
  actionHref: string;
  actionLabel: string;
}) {
  // 처음에는 확인이 필요한 항목을 열어 둔다. 의뢰자가 가장 먼저 봐야 하는 것이기 때문이다
  const firstCheck = items.findIndex((t) => t.result === "check");
  const [index, setIndex] = useState(firstCheck < 0 ? 0 : firstCheck);
  const detailRef = useRef<HTMLDivElement>(null);
  const item = items[index];

  /** 좁은 화면에서는 목록 아래에 상세가 있으므로, 항목을 누르면 상세로 내려간다 */
  const open = (i: number) => {
    setIndex(i);
    if (window.matchMedia("(max-width: 1023px)").matches) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      detailRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }
  };
  const pass = item.result === "pass";
  const passCount = items.filter((t) => t.result === "pass").length;
  const checkCount = items.length - passCount;

  return (
    <div className="flex flex-col items-start gap-6 lg:flex-row">
      {/* 왼쪽: 전체 결과와 항목 목록 */}
      <Card className="flex w-full flex-col gap-3 lg:sticky lg:top-20 lg:w-[340px] lg:shrink-0">
        <div>
          <p className="text-[13px] text-muted">확인된 항목</p>
          <p className="flex items-baseline gap-1.5">
            <span className="text-4xl leading-none font-bold tracking-[-0.03em] text-ok">{passCount}</span>
            <span className="text-lg font-bold text-muted">/ {items.length}개</span>
          </p>
          {/* 항목 하나가 한 칸. 색만 봐도 어디가 남았는지 안다 */}
          <div className="mt-3 flex gap-1" aria-hidden>
            {items.map((t) => (
              <span
                key={t.no}
                className={`h-2 flex-1 rounded-full ${t.result === "pass" ? "bg-ok" : "bg-warn"}`}
              />
            ))}
          </div>
          <p className="mt-2 text-sm">
            {checkCount > 0 ? (
              <span className="font-medium text-warn">확인이 필요한 항목이 {checkCount}개 있습니다.</span>
            ) : (
              <span className="font-medium text-ok">모든 항목이 확인됐습니다.</span>
            )}
          </p>
        </div>

        <ol className="-mx-2 flex flex-col">
          {items.map((t, i) => {
            const on = i === index;
            return (
              <li key={t.no}>
                <button
                  type="button"
                  onClick={() => open(i)}
                  aria-current={on ? "true" : undefined}
                  className={`flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left text-sm lg:py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-teal ${
                    on ? "bg-teal-soft font-bold" : "hover:bg-surface"
                  }`}
                >
                  <StatusIcon result={t.result} size={20} />
                  <span className="min-w-0 flex-1 truncate">
                    {t.no}. {t.name}
                  </span>
                  <span className={`shrink-0 text-xs font-medium ${t.result === "pass" ? "text-ok" : "text-warn"}`}>
                    {t.result === "pass" ? "확인됨" : "확인 필요"}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="flex flex-col gap-2 border-t border-line pt-3">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-[13px] text-muted">이번에 지급할 금액</p>
            <p className="text-lg font-bold">{amount}</p>
          </div>
          <Link href={actionHref} className={btnClass("primary", "md", "w-full")}>
            {actionLabel}
          </Link>
        </div>
      </Card>

      {/* 오른쪽: 고른 항목 */}
      <div ref={detailRef} className="flex w-full min-w-0 flex-1 scroll-mt-28 flex-col gap-4">
        <div className="flex flex-col overflow-hidden rounded-xl border border-line bg-white text-navy" aria-live="polite">
          {/* 결과를 가장 먼저, 가장 크게 */}
          <div className={`flex items-center gap-4 px-6 py-5 sm:px-8 ${pass ? "bg-ok-soft" : "bg-warn-soft"}`}>
            <StatusIcon result={item.result} size={44} />
            <div className="min-w-0">
              <p className={`text-[13px] font-bold ${pass ? "text-ok" : "text-warn"}`}>
                {item.no}번 항목 · {pass ? "확인됨" : "확인 필요"}
              </p>
              <h2 className="text-2xl leading-tight font-bold tracking-[-0.02em]">{item.name}</h2>
            </div>
          </div>

          <div className="flex flex-col gap-5 px-6 py-6 sm:px-8">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <p className="text-[13px] font-bold text-muted">계약할 때 정한 확인 방법</p>
                <p>{item.how}</p>
              </div>
              <div className="flex flex-col gap-1">
                <p className={`text-[13px] font-bold ${pass ? "text-ok" : "text-warn"}`}>매니저가 점검한 결과</p>
                <p className="font-medium">{item.note || "따로 남긴 말이 없습니다."}</p>
              </div>
            </div>

            {item.shots ? (
              item.shots.length > 0 ? (
                <div className="flex flex-col gap-3">
                  <p className="text-[13px] font-bold text-muted">매니저가 점검하며 남긴 화면 {item.shots.length}장</p>
                  {item.shots.map((src, i) => (
                    <a
                      key={src}
                      href={src}
                      target="_blank"
                      rel="noreferrer"
                      className="block overflow-hidden rounded-lg border border-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
                    >
                      {/* 저장소가 잠깐만 열어 주는 주소라 그림을 그대로 싣는다 */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={src}
                        alt={`${item.no}번 항목을 점검하며 남긴 화면 ${i + 1}`}
                        loading="lazy"
                        className="h-auto w-full"
                      />
                    </a>
                  ))}
                </div>
              ) : (
                <p className="rounded-lg bg-surface px-4 py-3 text-[13px] text-muted">
                  이 항목에는 매니저가 남긴 화면이 없습니다.
                </p>
              )
            ) : (
            /* 점검 화면 자리. 실제 화면이 아니라는 것을 그림 안에 적어 둔다 */
            <figure className="overflow-hidden rounded-lg border border-line">
              <div className="flex items-center gap-1.5 border-b border-line bg-surface px-3 py-2" aria-hidden>
                <span className="size-2.5 rounded-full bg-line" />
                <span className="size-2.5 rounded-full bg-line" />
                <span className="size-2.5 rounded-full bg-line" />
                <span className="ml-2 h-5 flex-1 rounded bg-white" />
              </div>
              <div className="relative flex flex-col gap-2.5 bg-white p-5" aria-hidden>
                <span className="h-3 w-1/3 rounded bg-line" />
                <span className="h-3 w-2/3 rounded bg-surface" />
                <span className="h-3 w-1/2 rounded bg-surface" />
                <span className={`mt-1 h-8 w-28 rounded-md ${pass ? "bg-ok-soft" : "bg-warn-soft"}`} />
              </div>
              <figcaption className="border-t border-line bg-surface px-4 py-2.5 text-[13px] text-muted">
                매니저가 점검하며 남긴 화면이 여기에 나옵니다.
              </figcaption>
            </figure>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-line px-6 py-4 sm:px-8">
            <button
              type="button"
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              disabled={index === 0}
              className={btnClass("ghost", "sm")}
            >
              ← 이전 항목
            </button>
            <p className="text-sm text-muted">
              {index + 1} / {items.length}
            </p>
            <button
              type="button"
              onClick={() => setIndex((i) => Math.min(items.length - 1, i + 1))}
              disabled={index === items.length - 1}
              className={btnClass("ghost", "sm")}
            >
              다음 항목 →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
