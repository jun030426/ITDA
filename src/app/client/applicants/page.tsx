import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Btn, Card, Chip, PageBody, PageTitle, StatusIcon } from "@/components/ui";
import { days, money } from "@/lib/format";
import { answerSummary } from "@/lib/projects";
import { terms } from "@/lib/sample";
import { loadClientWork } from "../load";

export const metadata: Metadata = { title: "추천 지원자 비교" };

type Props = { searchParams: Promise<{ p?: string }> };

const LABEL = "text-[13px] text-muted";
// 지원자 카드의 줄. 넓은 화면에서는 옆 카드와 줄 높이를 맞춘다(subgrid)
const ROW = "flex flex-col gap-0.5 lg:border-t lg:border-line lg:py-3.5";
// 추천받은 곳 수만큼 칸을 나눈다
const COLS: Record<number, string> = {
  1: "lg:grid-cols-1 lg:max-w-[420px]",
  2: "lg:grid-cols-2",
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
};

/**
 * 추천 지원자 비교.
 * 눈이 가는 순서: ① 지원자 이름 → ② 견적 금액(가장 큰 글씨) → ③ 기간 → ④ 과업 항목에 대한 답 → ⑤ 계약 버튼.
 * 추천받은 곳을 같은 줄에 같은 순서로 두고, 어느 한 곳도 더 눈에 띄게 하지 않는다. 고르는 것은 의뢰자다.
 */
async function Applicants({ searchParams }: Props) {
  const { p } = await searchParams;
  const work = await loadClientWork(p);
  // 의뢰자에게는 매니저가 추천한 지원서만 보인다
  const list = work.applications;
  const picking = work.status === "recommended";

  return (
    <PageBody>
      <PageTitle
        title="추천 지원자 비교"
        sub={
          list.length > 0
            ? `${work.title} · 매니저가 추천한 ${list.length}곳을 같은 기준으로 봅니다.`
            : work.title
        }
        right={picking ? <Chip kind="warn">고를 차례</Chip> : null}
      />

      {list.length === 0 ? (
        <Card className="text-sm text-muted">
          아직 매니저가 추천한 지원자가 없습니다. 추천이 도착하면 내 프로젝트에서 알려 드립니다.
        </Card>
      ) : (
        <ul
          className={`grid gap-4 lg:grid-rows-[repeat(7,auto)] lg:gap-x-4 lg:gap-y-0 ${COLS[Math.min(list.length, 4)]}`}
        >
          {list.map((a, i) => {
            // 가린 이름이 서로 같을 수 있어 지원한 순서대로 A, B, C, D를 붙인다
            const name = `지원자 ${"ABCD"[i] ?? i + 1}`;
            const summary = answerSummary(a.answers);
            const changes = a.answers.filter((x) => x.answer === "change");
            return (
              <li
                key={a.id}
                className="flex flex-col gap-4 rounded-xl border border-line bg-white p-6 text-navy lg:row-span-7 lg:grid lg:grid-rows-subgrid lg:gap-0"
              >
                <div className="flex items-center justify-between gap-2 lg:pb-4">
                  <h2 className="flex items-baseline gap-2 text-xl font-bold">
                    {name}
                    <span className="text-sm font-medium text-muted">{a.partnerLabel}</span>
                  </h2>
                  <Chip kind="line">{a.partnerKind}</Chip>
                </div>

                <div className={ROW}>
                  <p className={LABEL}>견적 금액</p>
                  <p className="text-[30px] leading-tight font-bold tracking-[-0.03em]">{money(a.amount)}</p>
                </div>

                <div className={ROW}>
                  <p className={LABEL}>예상 기간</p>
                  <p className="text-lg font-bold">{days(a.period)}</p>
                </div>

                <div className={ROW}>
                  <p className={LABEL}>비슷한 경험</p>
                  <p className="whitespace-pre-line">{a.experience || "적지 않음"}</p>
                </div>

                <div className={ROW}>
                  <p className={LABEL}>소개와 기술</p>
                  <p className="text-sm whitespace-pre-line">{a.partnerIntro || "적지 않음"}</p>
                  {a.partnerSkills.length > 0 ? (
                    <p className="mt-1 flex flex-wrap gap-1.5">
                      {a.partnerSkills.map((k) => (
                        <Chip key={k} kind="line">
                          {k}
                        </Chip>
                      ))}
                    </p>
                  ) : null}
                </div>

                <div className={ROW}>
                  <p className={LABEL}>과업 항목에 대한 답</p>
                  <p className="flex items-start gap-2">
                    <span className="mt-0.5">
                      <StatusIcon result={summary.allOk ? "pass" : "check"} size={20} />
                    </span>
                    <span>{summary.text}</span>
                  </p>
                  {changes.length > 0 ? (
                    <ul className="mt-1 flex flex-col gap-1 pl-7 text-sm text-muted">
                      {changes.map((x) => (
                        <li key={x.no}>
                          {x.no}번: {x.memo}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>

                <div className="lg:pt-2">
                  {picking ? (
                    <Btn href={`/client/contract?p=${work.id}&a=${a.id}`} kind="outline" className="w-full">
                      {name}와 계약하기
                    </Btn>
                  ) : (
                    <p className="text-sm font-medium text-muted">
                      {a.status === "selected" ? "이곳과 계약했습니다." : "계약하지 않았습니다."}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Card tone="gray" className="flex flex-col gap-2 text-sm text-muted">
        <div className="flex items-center gap-2">
          <Chip kind="teal">알아 두기</Chip>
        </div>
        <ul className="flex list-disc flex-col gap-1 pl-5">
          <li>{terms.recommend}</li>
          <li>{terms.vat}</li>
          <li>{terms.fee}</li>
          <li>수행자는 가입한 이메일의 앞 두 글자로 표시합니다.</li>
        </ul>
      </Card>
      <Link href="/client/projects" className="text-sm font-medium text-muted hover:text-navy">
        ← 내 프로젝트로
      </Link>
    </PageBody>
  );
}

export default function ApplicantsPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <PageBody>
          <PageTitle title="추천 지원자 비교" sub="불러오는 중입니다." />
        </PageBody>
      }
    >
      <Applicants searchParams={searchParams} />
    </Suspense>
  );
}
