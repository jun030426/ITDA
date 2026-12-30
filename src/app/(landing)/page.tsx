import Image from "next/image";
import Link from "next/link";
import { CheckPreview } from "@/components/landing/check-preview";
import { HeroSequence } from "@/components/landing/hero-sequence";
import { Btn, Chip, Container, Example } from "@/components/ui";
import { FAQ, FLOW, FLOW_WHO, MANAGER_TASKS, MANAGERS, POINTS } from "@/lib/content";
import { CATEGORIES, getListings } from "@/lib/projects";

/** 이미 정해 둔 기준 가운데 숫자로 말할 수 있는 것. 사업계획서에 없는 숫자는 넣지 않는다 */
const NUMBERS: [string, string, string][] = [
  ["2~4", "곳", "매니저가 추천하는 수행자"],
  ["10", "일", "결과물을 확인하는 기한"],
  ["15", "%", "수수료. 수행자가 부담합니다"],
];

/** 구역 머리의 번호표. 번호만 고정폭 글꼴로 적는다 */
function SectionLabel({ no, inverse, children }: { no: string; inverse?: boolean; children: string }) {
  return (
    <p className={`flex items-center gap-2.5 text-[13px] font-bold ${inverse ? "text-teal-inv" : "text-teal"}`}>
      <span className="font-mono font-medium">[ {no} ]</span>
      {children}
    </p>
  );
}

export default async function HomePage() {
  const listings = (await getListings()) ?? [];
  const openCount = listings.filter((l) => l.open).length;
  /** 첫 화면에 보여 줄 공고. 분야마다 모집 중인 것 한 건씩 */
  const featured = CATEGORIES.flatMap((c) => listings.find((l) => l.open && l.category === c) ?? []);
  return (
    <>
      {/* 첫 구역: 스크롤에 따라 이어지는 3D 장면. 걱정 세 가지와 푸는 방법이 이 안에 있다 */}
      <HeroSequence />

      {/* ITDA가 다른 점: 글보다 화면을 먼저 보여 준다 */}
      <section className="bg-white">
        <Container className="grid items-center gap-10 py-16 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14">
          <div>
            <SectionLabel no="01">ITDA가 다른 점</SectionLabel>
            <h2 className="mt-3 text-[clamp(30px,3.6vw,44px)] leading-[1.15] font-extrabold tracking-[-0.035em]">
              항목마다 확인한 뒤에
              <br />
              지급합니다
            </h2>
            <ol className="mt-7 border-b border-line">
              {POINTS.map((point, i) => (
                <li key={point} className="flex items-baseline gap-4 border-t border-line py-3.5">
                  <span className="font-mono text-[13px] font-medium text-teal">0{i + 1}</span>
                  <span>{point}</span>
                </li>
              ))}
            </ol>
            <div className="mt-8 flex flex-wrap gap-3">
              <Btn href="/demo">확인 화면 직접 보기</Btn>
              <Btn href="/how-it-works" kind="ghost">
                이용방법 보기
              </Btn>
            </div>
          </div>
          <CheckPreview />
        </Container>

        {/* 숫자로 말할 수 있는 기준. 실적이 아니라 이미 정해 둔 약속이다 */}
        <Container className="pb-16 sm:pb-20">
          <dl className="grid border-t border-l border-line sm:grid-cols-3">
            {NUMBERS.map(([num, unit, label]) => (
              <div key={label} className="flex flex-col-reverse gap-1 border-r border-b border-line px-6 py-7">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="text-[clamp(44px,5vw,64px)] leading-none font-extrabold tracking-[-0.04em]">
                  {num}
                  <span className="ml-1 text-[0.42em] font-bold tracking-normal text-teal">{unit}</span>
                </dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      {/* 이용 흐름 */}
      <section className="border-y border-line">
        <Container className="flex flex-col gap-10 py-16 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <SectionLabel no="02">진행 순서</SectionLabel>
              <h2 className="mt-3 text-[clamp(30px,3.6vw,44px)] leading-[1.15] font-extrabold tracking-[-0.035em]">
                이렇게 진행됩니다
              </h2>
              <p className="mt-2 text-muted">
                상담 신청부터 지급까지 여섯 단계입니다. 과업 항목 정리와 점검은 매니저가 맡습니다.
              </p>
            </div>
            <Btn href="/how-it-works" kind="outline" size="sm">
              자세히 보기
            </Btn>
          </div>
          {/* 카드를 띄우지 않고 선으로만 나눈 표. 도면처럼 보이게 한다 */}
          <ol className="grid border-t border-l border-line bg-white sm:grid-cols-2 lg:grid-cols-3">
            {FLOW.map(([title, body], i) => (
              <li key={title} className="border-r border-b border-line p-6 sm:p-7">
                {/* 단계마다 누가 하는 일인지. 의뢰자가 나서는 단계만 색을 넣는다 */}
                <div className="flex items-center justify-between gap-3">
                  <p className="font-mono text-[13px] font-medium text-teal">[ 0{i + 1} ]</p>
                  <Chip kind={FLOW_WHO[i].includes("의뢰자") ? "teal" : "neutral"}>{FLOW_WHO[i]}</Chip>
                </div>
                <p className="mt-4 text-xl font-bold tracking-[-0.02em]">{title}</p>
                <p className="mt-1 text-sm text-muted">{body}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* 매니저: 누가 맡는지와 맡는 일. 사람 소개는 자료를 받으면 나온다 */}
      <section className="bg-ink text-white">
        <Container className="grid gap-10 py-16 sm:py-20 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
          <div>
            <SectionLabel no="03" inverse>
              매니저
            </SectionLabel>
            <h2 className="mt-3 text-[clamp(30px,3.6vw,44px)] leading-[1.15] font-extrabold tracking-[-0.035em]">
              ITDA 팀이 직접
              <br />
              매니저를 맡습니다
            </h2>
            <p className="mt-4 text-mist">
              과업 항목 정리부터 점검까지 매니저가 맡습니다. 의뢰자는 점검 결과를 보고 결정합니다.
            </p>
            {MANAGERS.length > 0 ? (
              <ul className="mt-8 flex flex-col gap-4">
                {MANAGERS.map((m) => (
                  <li key={m.name} className="flex items-center gap-4">
                    {m.photo ? (
                      <Image
                        src={m.photo}
                        alt=""
                        width={56}
                        height={56}
                        className="size-14 rounded-full object-cover"
                      />
                    ) : (
                      <span
                        aria-hidden
                        className="flex size-14 items-center justify-center rounded-full bg-white/10 text-lg font-bold"
                      >
                        {m.name.slice(0, 1)}
                      </span>
                    )}
                    <div>
                      <p className="font-bold">{m.name}</p>
                      <p className="text-sm text-mist">{m.role}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="mt-8">
              <Btn href="/consult" kind="inverse">
                매니저와 상담하기
              </Btn>
            </div>
          </div>
          <div>
            <p className="text-sm font-bold text-mist">매니저가 맡는 일</p>
            <ol className="mt-3 border-b border-white/15">
              {MANAGER_TASKS.map((task, i) => (
                <li key={task} className="flex items-baseline gap-4 border-t border-white/15 py-4">
                  <span className="font-mono text-[13px] font-medium text-teal-inv">0{i + 1}</span>
                  <span>{task}</span>
                </li>
              ))}
            </ol>
          </div>
        </Container>
      </section>

      {/* 모집 중인 공고 */}
      <section className="border-b border-line bg-white">
        <Container className="flex flex-col gap-10 py-16 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <SectionLabel no="04">공고</SectionLabel>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <h2 className="text-[clamp(30px,3.6vw,44px)] leading-[1.15] font-extrabold tracking-[-0.035em]">
                  지금 모집 중인 프로젝트
                </h2>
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
            {featured.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/projects/${p.id}`}
                  className="flex h-full flex-col gap-3 rounded-xl border border-line bg-surface p-6 transition-shadow hover:shadow-[0_4px_18px_rgba(27,42,74,0.08)]"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Chip kind="teal">모집 중</Chip>
                    <Chip kind="line">{p.category}</Chip>
                    {p.isSample ? <Example /> : null}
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
          <div>
            <SectionLabel no="05">질문과 답</SectionLabel>
            <h2 className="mt-3 text-[clamp(30px,3.6vw,44px)] leading-[1.15] font-extrabold tracking-[-0.035em]">
              자주 묻는 질문
            </h2>
          </div>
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
            <h2 className="text-[clamp(30px,3.6vw,44px)] leading-[1.15] font-extrabold tracking-[-0.035em]">
              만들고 싶은 것부터 알려 주세요
            </h2>
            <p className="mt-2 text-mist">
              상담을 신청하면 매니저가 프로젝트를 등록해 드립니다.
            </p>
          </div>
          <Btn href="/consult" kind="inverse">
            상담 신청하기
          </Btn>
        </Container>
      </section>
    </>
  );
}
