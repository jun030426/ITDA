import type { Metadata } from "next";
import Link from "next/link";
import { Chip, Example, PageBody, PageTitle } from "@/components/ui";
import { listings } from "@/lib/sample";

export const metadata: Metadata = { title: "프로젝트 찾기" };

export default function ProjectsPage() {
  return (
    <PageBody>
      <PageTitle
        title="프로젝트 찾기"
        sub="매니저가 등록한 프로젝트입니다. 공고마다 과업 항목과 확인 방법이 정리되어 있습니다."
        right={<Example />}
      />

      <ul className="flex flex-col gap-4">
        {listings.map((p, i) => (
          <li key={i}>
            <Link
              href={`/projects/${p.id}`}
              className="flex flex-col gap-5 rounded-lg border border-line bg-white p-6 transition-shadow hover:shadow-[0_4px_18px_rgba(27,42,74,0.08)] md:flex-row md:items-center md:justify-between"
            >
              <div className="flex min-w-0 flex-col gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Chip kind="teal">{p.status}</Chip>
                  <Chip kind="ok">확인 방법이 정해진 항목 {p.items}개</Chip>
                </div>
                <h2 className="text-lg font-bold">{p.title}</h2>
                <p className="text-sm text-muted">
                  예상 금액 <span className="font-medium text-navy">{p.amount}</span>
                  <span className="mx-2 text-line">|</span>
                  예상 기간 <span className="font-medium text-navy">{p.period}</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {p.tags.map((t) => (
                    <Chip key={t}>{t}</Chip>
                  ))}
                </div>
              </div>
              <div className="flex shrink-0 gap-4 text-sm text-muted md:flex-col md:items-end md:gap-1">
                <span>{p.deadline}</span>
                <span>{p.applicants}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </PageBody>
  );
}
