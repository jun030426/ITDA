"use client";

import Link from "next/link";
import { useState } from "react";
import { Chip } from "@/components/ui";
import type { Listing } from "@/lib/projects";

const ALL = "전체";

/** 공고 목록. 분야를 골라 볼 수 있다 */
export function ListingList({
  listings,
  categories,
  openCount,
}: {
  listings: Listing[];
  categories: readonly string[];
  openCount: number;
}) {
  const [category, setCategory] = useState(ALL);
  const shown = category === ALL ? listings : listings.filter((l) => l.category === category);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="분야">
          {[ALL, ...categories].map((name) => {
            const on = name === category;
            return (
              <button
                key={name}
                type="button"
                aria-pressed={on}
                onClick={() => setCategory(name)}
                className={`h-9 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal ${
                  on
                    ? "border-ink bg-ink text-white"
                    : "border-line bg-white text-muted hover:border-navy hover:text-navy"
                }`}
              >
                {name}
              </button>
            );
          })}
        </div>
        <p className="text-sm text-muted">
          모집 중 <span className="font-bold text-navy">{openCount}건</span>
          <span className="mx-2 text-line">|</span>
          전체 {listings.length}건
        </p>
      </div>

      <ul className="flex flex-col gap-4">
        {shown.map((p) => (
          <li key={p.id}>
            <Link
              href={`/projects/${p.id}`}
              className="group flex flex-col rounded-xl border border-line bg-white transition-shadow hover:shadow-[0_4px_18px_rgba(27,42,74,0.08)] md:flex-row"
            >
              {/* 왼쪽: 무엇을 만드는 일인지 */}
              <div className={`flex min-w-0 flex-1 flex-col gap-2.5 p-6 ${p.open ? "" : "opacity-60"}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <Chip kind={p.open ? "teal" : "neutral"}>{p.open ? "모집 중" : "모집 마감"}</Chip>
                  <Chip kind="line">{p.category}</Chip>
                  <Chip kind="ok">확인 방법이 정해진 항목 {p.tasks.length}개</Chip>
                  {/* 예시 공고는 줄마다 표시한다. 실제 공고와 섞여 있기 때문이다 */}
                  {p.isSample ? <Chip kind="line">예시</Chip> : null}
                </div>
                <h2 className="text-xl font-bold group-hover:text-teal">{p.title}</h2>
                <p className="line-clamp-2 text-sm text-muted">{p.summary}</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {p.tags.map((t) => (
                    <Chip key={t}>{t}</Chip>
                  ))}
                  <span className="ml-1 text-[13px] text-faint">
                    {p.registered} 등록 · 지원 {p.applicants}곳
                  </span>
                </div>
              </div>

              {/* 오른쪽: 지원할지 정하는 숫자. 금액을 가장 크게 둔다 */}
              <div
                className={`flex shrink-0 flex-row flex-wrap items-end justify-between gap-x-6 gap-y-2 border-t border-line p-6 md:w-[220px] md:flex-col md:items-stretch md:justify-center md:gap-3 md:border-t-0 md:border-l ${p.open ? "" : "opacity-60"}`}
              >
                <div>
                  <p className="text-xs text-muted">예상 금액</p>
                  <p className="text-2xl leading-tight font-bold tracking-[-0.02em]">{p.amount}</p>
                </div>
                <dl className="flex gap-5 text-sm md:flex-col md:gap-1">
                  <div className="flex gap-2 md:justify-between">
                    <dt className="text-muted">기간</dt>
                    <dd className="font-bold">{p.period}</dd>
                  </div>
                  <div className="flex gap-2 md:justify-between">
                    <dt className="text-muted">지원</dt>
                    <dd className={`font-bold ${p.open ? "text-teal" : ""}`}>{p.deadline}</dd>
                  </div>
                </dl>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
