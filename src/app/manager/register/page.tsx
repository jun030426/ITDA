import type { Metadata } from "next";
import { Suspense } from "react";
import { Chip, PageBody, PageTitle } from "@/components/ui";
import { getViewer } from "@/lib/auth";
import { monthDay } from "@/lib/format";
import { getRecentConsultations } from "@/lib/projects";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "프로젝트 등록" };

/** 사이트로 들어온 최근 상담 신청. 등록할 때 옆에 두고 본다 */
async function Consults() {
  const viewer = await getViewer();
  if (!viewer || (viewer.role !== "manager" && viewer.role !== "owner")) return null;
  const consults = await getRecentConsultations(5);
  if (consults === null) {
    return <p className="text-sm text-danger">상담 신청을 불러오지 못했습니다.</p>;
  }
  if (consults.length === 0) {
    return <p className="text-sm text-muted">아직 들어온 상담 신청이 없습니다.</p>;
  }
  return (
    <ul className="flex flex-col divide-y divide-line">
      {consults.map((c) => (
        <li key={c.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <span className="font-bold">{c.name}</span>
            <span className="text-muted">{c.phone}</span>
            {c.isGovFunded ? <Chip kind="line">정부지원</Chip> : null}
          </div>
          <p className="line-clamp-3 text-sm text-muted">{c.wish}</p>
          <p className="text-xs text-faint">
            {monthDay(c.createdAt)} 신청{c.contactTime ? ` · 연락 ${c.contactTime}` : ""}
          </p>
        </li>
      ))}
    </ul>
  );
}

export default function RegisterPage() {
  return (
    <PageBody>
      <PageTitle title="프로젝트 등록" sub="의뢰자와 상담한 내용으로 매니저가 프로젝트를 올립니다." />
      <RegisterForm
        aside={
          <Suspense fallback={<p className="text-sm text-muted">불러오는 중…</p>}>
            <Consults />
          </Suspense>
        }
      />
    </PageBody>
  );
}
