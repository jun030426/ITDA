import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Btn, Card, CardTitle, Chip, Example, KV, PageBody, PageTitle, Table } from "@/components/ui";
import { listings, terms } from "@/lib/sample";

type Props = { params: Promise<{ id: string }> };

/** 공고마다 화면을 미리 만들어 둔다 */
export function generateStaticParams() {
  return listings.map((l) => ({ id: l.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: listings.find((l) => l.id === id)?.title ?? "공고 상세" };
}

/**
 * 주소의 공고 이름(params)은 Suspense 안에서 읽는다.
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
  const listing = listings.find((l) => l.id === id);
  if (!listing) notFound();

  return (
    <PageBody>
      <PageTitle
        title={listing.title}
        sub="매니저가 의뢰자와 상담한 뒤 등록한 공고입니다."
        right={
          <div className="flex gap-2">
            <Chip kind={listing.open ? "teal" : "neutral"}>{listing.open ? "모집 중" : "모집 마감"}</Chip>
            <Example />
          </div>
        }
      />

      <div className="flex flex-col items-start gap-6 lg:flex-row">
        <div className="flex w-full min-w-0 flex-1 flex-col gap-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              ["예상 금액 (부가세 별도)", listing.amount],
              ["예상 기간", listing.period],
              ["예상 시작일", listing.start],
            ].map(([k, v]) => (
              <Card key={k} className="flex flex-col gap-1">
                <p className="text-[13px] text-muted">{k}</p>
                <p className="text-xl font-bold">{v}</p>
              </Card>
            ))}
          </div>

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
            <Table
              head={["번호", "과업 항목", "확인 방법"]}
              widths={["w-[60px]", "w-[190px]"]}
              rows={listing.tasks.map((t, i) => [
                i + 1,
                <span key="n" className="font-medium">
                  {t.name}
                </span>,
                t.how,
              ])}
            />
          </Card>
        </div>

        <div className="flex w-full flex-col gap-4 lg:sticky lg:top-24 lg:w-[320px] lg:shrink-0">
          <Card className="flex flex-col gap-4">
            <CardTitle>{listing.open ? "이 프로젝트에 지원하기" : "모집이 끝난 공고입니다"}</CardTitle>
            <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm text-muted">
              <li>과업 항목마다 답을 적어 지원합니다.</li>
              <li>{terms.fee}</li>
              <li>{terms.handover.replace("넘겨받습니다", "넘깁니다")}</li>
            </ul>
            {listing.open ? <Btn href="/partner/apply">지원하기</Btn> : <Btn disabled>모집 마감</Btn>}
            <Btn href="/projects" kind="ghost">
              목록으로
            </Btn>
          </Card>

          <Card className="flex flex-col gap-3">
            <CardTitle>공고 정보</CardTitle>
            <KV
              rows={[
                ["의뢰자", `${listing.client} · ${listing.clientKind}`],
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
