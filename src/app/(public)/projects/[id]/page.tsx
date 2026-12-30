import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Btn, Card, CardTitle, Chip, Example, KV, PageBody, PageTitle, TaskList } from "@/components/ui";
import { getListing, stageLine } from "@/lib/projects";
import { terms } from "@/lib/sample";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: (await getListing(id))?.title ?? "공고 상세" };
}

/**
 * 주소의 공고 아이디(params)는 Suspense 안에서 읽는다.
 * 그래야 어느 공고를 눌러도 같은 틀을 먼저 보여 주고 바로 넘어간다.
 */
export default function ProjectDetailPage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <PageBody>
          <PageTitle title="공고 상세" sub="공고를 불러오는 중입니다." />
        </PageBody>
      }
    >
      <ProjectDetail params={params} />
    </Suspense>
  );
}

async function ProjectDetail({ params }: Props) {
  const { id } = await params;
  const listing = await getListing(id);
  if (!listing) notFound();

  return (
    <PageBody>
      <PageTitle
        title={listing.title}
        sub="매니저가 의뢰자와 상담한 뒤 등록한 공고입니다."
        right={
          <div className="flex gap-2">
            <Chip kind={listing.open ? "teal" : "neutral"}>{listing.open ? "모집 중" : "모집 마감"}</Chip>
            {listing.isSample ? <Example /> : null}
          </div>
        }
      />

      <div className="flex flex-col items-start gap-6 lg:flex-row">
        <div className="flex w-full min-w-0 flex-1 flex-col gap-6">
          <dl className="grid grid-cols-3 divide-x divide-line rounded-xl border border-line bg-white text-navy">
            {[
              ["예상 기간", listing.period],
              ["예상 시작일", listing.start],
              ["과업 항목", `${listing.tasks.length}개`],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col gap-0.5 px-4 py-4 sm:px-6">
                <dt className="text-[13px] text-muted">{k}</dt>
                <dd className="text-lg font-bold">{v}</dd>
              </div>
            ))}
          </dl>

          <Card className="flex flex-col gap-3">
            <CardTitle>프로젝트 설명</CardTitle>
            <p className="text-muted">{listing.summary}</p>
            <div className="flex flex-wrap gap-1.5">
              <Chip kind="line">{listing.category}</Chip>
              {listing.tags.map((t) => (
                <Chip key={t}>{t}</Chip>
              ))}
            </div>
          </Card>

          <Card className="flex flex-col gap-4">
            <div>
              <CardTitle>과업 항목과 확인 방법</CardTitle>
              <p className="mt-1 text-sm text-muted">
                의뢰자는 이 방법으로 결과물을 확인합니다. 계약할 때 함께 다시 봅니다.
              </p>
            </div>
            <TaskList
              items={listing.tasks.map((t) => ({
                no: t.no,
                name: t.name,
                sub: (
                  <>
                    <span className="font-bold text-teal">확인 방법</span> {t.how}
                  </>
                ),
              }))}
            />
            {listing.stages.length > 1 ? (
              <p className="rounded-lg bg-surface px-4 py-3 text-sm">
                <span className="font-bold">단계별 지급</span>{" "}
                <span className="text-muted">{stageLine(listing.stages)}</span>
              </p>
            ) : null}
          </Card>
        </div>

        <div className="flex w-full flex-col gap-4 lg:sticky lg:top-24 lg:w-[320px] lg:shrink-0">
          <Card className="flex flex-col gap-4">
            <div>
              <p className="text-[13px] text-muted">예상 금액 (부가세 별도)</p>
              <p className="text-[28px] leading-tight font-bold tracking-[-0.02em]">{listing.amount}</p>
              <p className="mt-1 text-sm text-muted">
                {listing.period} ·{" "}
                <span className={listing.open ? "font-medium text-teal" : ""}>{listing.deadline}</span>
              </p>
            </div>
            {!listing.open ? (
              <Btn disabled>모집 마감</Btn>
            ) : listing.isSample ? (
              <>
                <Btn disabled>예시 공고입니다</Btn>
                <p className="text-[13px] text-muted">
                  화면을 보여 주려고 만든 공고라 지원할 수 없습니다. &ldquo;예시&rdquo; 표시가 없는 공고에 지원해 주세요.
                </p>
              </>
            ) : (
              <Btn href={`/partner/apply?p=${listing.id}`}>이 프로젝트에 지원하기</Btn>
            )}
            <ul className="flex list-disc flex-col gap-1.5 border-t border-line pt-4 pl-5 text-sm text-muted">
              <li>과업 항목마다 답을 적어 지원합니다.</li>
              <li>{terms.fee}</li>
              <li>{terms.handover.replace("넘겨받습니다", "넘깁니다")}</li>
            </ul>
            <Link href="/projects" className="text-sm font-medium text-muted hover:text-navy">
              ← 프로젝트 목록으로
            </Link>
          </Card>

          <Card className="flex flex-col gap-3">
            <CardTitle>공고 정보</CardTitle>
            <KV
              rows={[
                ["의뢰자", listing.clientKind ? `${listing.client} · ${listing.clientKind}` : listing.client],
                ["등록", listing.registered],
                ["지원 마감", listing.deadline],
                ["지원", `${listing.applicants}곳`],
              ]}
            />
          </Card>
        </div>
      </div>
    </PageBody>
  );
}
