import Link from "next/link";
import { CheckPreview } from "@/components/landing/check-preview";
import { HeroSequence } from "@/components/landing/hero-sequence";
import { Btn, Chip, Container, Example } from "@/components/ui";
import { FAQ, FLOW, POINTS } from "@/lib/content";
import { CATEGORIES, listings, openCount } from "@/lib/sample";

/** 첫 화면에 보여 줄 공고. 분야마다 모집 중인 것 한 건씩 */
const FEATURED = CATEGORIES.flatMap((c) => listings.find((l) => l.open && l.category === c) ?? []);

export default function HomePage() {
  return (
    <>
      {/* 첫 구역: 스크롤에 따라 이어지는 3D 장면. 걱정 세 가지와 푸는 방법이 이 안에 있다 */}
      <HeroSequence />

      {/* ITDA가 다른 점: 글보다 화면을 먼저 보여 준다 */}
      <section className="bg-white">
        <Container className="grid items-center gap-10 py-16 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14">
          <div>
            <p className="text-[13px] font-bold tracking-[0.08em] text-teal">ITDA가 다른 점</p>
            <h2 className="mt-2 text-[clamp(30px,3.6vw,44px)] leading-tight font-bold tracking-[-0.03em]">
              항목마다 확인한 뒤에
              <br />
              지급합니다
            </h2>
            <ol className="mt-6 flex flex-col gap-4">
              {POINTS.map((point, i) => (
                <li key={point} className="flex items-start gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-teal-soft text-[13px] font-bold text-teal">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{point}</span>
                </li>
              ))}
            </ol>
            <div className="mt-8 flex flex-wrap gap-3">
              <Btn href="/client/review">확인 화면 직접 보기</Btn>
              <Btn href="/how-it-works" kind="ghost">
                이용방법 보기
              </Btn>
            </div>
          </div>
          <CheckPreview />
        </Container>
      </section>

      {/* 이용 흐름 */}
      <section className="border-y border-line">
        <Container className="flex flex-col gap-10 py-16 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-[clamp(30px,3.6vw,44px)] leading-tight font-bold tracking-[-0.03em]">
                이렇게 진행됩니다
              </h2>
              <p className="mt-2 text-muted">
                상담 신청부터 지급까지 여섯 단계입니다.
              </p>
            </div>
            <Btn href="/how-it-works" kind="outline" size="sm">
              자세히 보기
            </Btn>
          </div>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FLOW.map(([title, body], i) => (
              <li key={title} className="rounded-xl border border-line bg-white p-6">
                <p className="text-[13px] font-bold tracking-[0.08em] text-teal">0{i + 1}</p>
                <p className="mt-2 text-lg font-bold">{title}</p>
                <p className="mt-1 text-sm text-muted">{body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* 모집 중인 공고 */}
      <section className="border-b border-line bg-white">
        <Container className="flex flex-col gap-10 py-16 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-[clamp(30px,3.6vw,44px)] leading-tight font-bold tracking-[-0.03em]">
                  지금 모집 중인 프로젝트
                </h2>
                <Example />
              </div>
              <p className="mt-2 text-muted">
                매니저가 등록한 공고 {openCount}건이 수행자를 기다리고 있습니다.
              </p>
            </div>
            <Btn href="/projects" kind="outline" size="sm">
              전체 보기
            </Btn>
          </div>
          <ul className="grid gap-4 lg:grid-cols-3">
            {FEATURED.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/projects/${p.id}`}
                  className="flex h-full flex-col gap-3 rounded-xl border border-line bg-surface p-6 transition-shadow hover:shadow-[0_4px_18px_rgba(27,42,74,0.08)]"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Chip kind="teal">모집 중</Chip>
                    <Chip kind="line">{p.category}</Chip>
                  </div>
                  <h3 className="text-lg font-bold">{p.title}</h3>
                  <p className="line-clamp-2 text-sm text-muted">{p.summary}</p>
                  <p className="mt-auto pt-2 text-sm text-muted">
                    예상 금액 <span className="font-bold text-navy">{p.amount}</span>
                    <span className="mx-2 text-line">|</span>
                    예상 기간 <span className="font-bold text-navy">{p.period}</span>
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-sm">
                    <span className="text-muted">확인 방법이 정해진 항목 {p.tasks.length}개</span>
                    <span className="font-medium text-teal">{p.deadline}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* 자주 묻는 질문 */}
      <section>
        <Container className="flex flex-col gap-8 py-16 sm:py-20">
          <h2 className="text-[clamp(30px,3.6vw,44px)] leading-tight font-bold tracking-[-0.03em]">
            자주 묻는 질문
          </h2>
          <div className="flex flex-col gap-3">
            {FAQ.map(([q, a]) => (
              <details
                key={q}
                className="group rounded-xl border border-line bg-white px-6 py-5"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                  {q}
                  <span
                    aria-hidden
                    className="text-xl text-faint transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 text-muted">{a}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      {/* 마지막 안내 */}
      <section className="bg-ink text-white">
        <Container className="page-band flex flex-col items-start justify-between gap-6 py-16 sm:py-20 md:flex-row md:items-center">
          <div>
            <h2 className="text-[clamp(30px,3.6vw,44px)] leading-tight font-bold tracking-[-0.03em]">
              만들고 싶은 것부터 알려 주세요
            </h2>
            <p className="mt-2 text-mist">
              상담을 신청하면 매니저가 프로젝트를 등록해 드립니다.
            </p>
          </div>
          <Btn href="/consult">상담 신청하기</Btn>
        </Container>
      </section>
    </>
  );
}
