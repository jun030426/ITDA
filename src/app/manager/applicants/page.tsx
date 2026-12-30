import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Card, Chip, PageBody, PageTitle } from "@/components/ui";
import { getViewer } from "@/lib/auth";
import { days, money } from "@/lib/format";
import { answerSummary, getWork } from "@/lib/projects";
import { RecommendForm, type Candidate } from "./recommend-form";

export const metadata: Metadata = { title: "지원자 추천" };

type Props = { searchParams: Promise<{ p?: string }> };

const APP_STATUS: Record<string, string> = {
  submitted: "검토 중",
  recommended: "추천함",
  not_recommended: "추천하지 않음",
  selected: "의뢰자가 계약함",
  not_selected: "의뢰자가 고르지 않음",
};

async function Applicants({ searchParams }: Props) {
  const { p } = await searchParams;
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/manager/projects");
  if (viewer.role !== "manager" && viewer.role !== "owner") redirect("/forbidden?need=manager");

  const work = await getWork(p);
  if (!work) redirect("/manager/projects");

  const candidates: Candidate[] = work.applications.map((a) => {
    const summary = answerSummary(a.answers);
    return {
      id: a.id,
      who: a.partnerEmail ?? a.partnerLabel,
      kind: a.partnerKind,
      amount: money(a.amount),
      period: days(a.period),
      experience: a.experience,
      intro: a.partnerIntro,
      skills: a.partnerSkills,
      allOk: summary.allOk,
      answer: summary.text,
      changes: a.answers
        .filter((x) => x.answer === "change")
        .map((x) => ({
          no: x.no,
          name: work.tasks.find((t) => t.no === x.no)?.name ?? "",
          memo: x.memo,
        })),
      status: APP_STATUS[a.status] ?? a.status,
    };
  });

  const canPick = work.status === "open" || work.status === "closed";

  return (
    <PageBody>
      <PageTitle
        title="지원자 추천"
        sub={`${work.title} · 예상 ${money(work.amount)} · ${days(work.period)}`}
        right={<Chip kind="line">지원 {candidates.length}곳</Chip>}
      />
      {candidates.length === 0 ? (
        <Card className="text-sm text-muted">아직 들어온 지원서가 없습니다.</Card>
      ) : (
        <RecommendForm projectId={work.id} candidates={candidates} canPick={canPick} />
      )}
      <Link href="/manager/projects" className="text-sm font-medium text-muted hover:text-navy">
        ← 프로젝트 관리로
      </Link>
    </PageBody>
  );
}

export default function ManagerApplicantsPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <PageBody>
          <PageTitle title="지원자 추천" sub="지원서를 불러오는 중입니다." />
        </PageBody>
      }
    >
      <Applicants searchParams={searchParams} />
    </Suspense>
  );
}
