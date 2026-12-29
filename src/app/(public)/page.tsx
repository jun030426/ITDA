import { Btn, Card, Chip, Container, Example } from "@/components/ui";
import { taskItems, terms } from "@/lib/sample";

const WORRIES = [
  {
    title: "다 됐는지 내가 알 수 있을까",
    body: "과업 항목마다 개발을 몰라도 할 수 있는 확인 방법을 계약할 때 정합니다.",
  },
  {
    title: "하나하나 직접 봐야 할까",
    body: "매니저가 먼저 점검합니다. 의뢰자는 정리된 결과만 봅니다.",
  },
  {
    title: "언제 돈을 줘야 할까",
    body: "그 확인이 지급 기준입니다. 확인 기한 10일을 계약서에 적습니다.",
  },
];

const FLOW = [
  ["상담 신청", "만들고 싶은 것을 평소 쓰는 말로 알려 줍니다."],
  ["매니저가 등록", "매니저가 상담한 내용으로 프로젝트를 올리고 과업 항목으로 정리합니다."],
  ["추천 지원자 비교", "매니저가 추천한 2~4곳을 같은 기준으로 나란히 봅니다."],
  ["계약", "과업 항목마다 확인 방법을 정하고 계약서에 적습니다."],
  ["진행과 점검", "수행자가 확인을 요청하면 매니저가 항목별로 먼저 점검합니다."],
  ["확인하고 지급", "점검 결과를 보고 지급을 승인하거나 수정을 요청합니다."],
];

const FAQ = [
  ["수수료는 누가 내나요?", `${terms.fee} ${terms.vat}`],
  ["결과물은 언제까지 확인해야 하나요?", `${terms.checkDays} ${terms.delay}`],
  ["소스코드와 계정은 언제 받나요?", terms.handover],
  ["매니저는 누구인가요?", "ITDA 팀이 직접 매니저를 맡습니다."],
  ["수행자는 어떻게 정해지나요?", `${terms.recommend} 의뢰자가 비교해서 고릅니다.`],
];

export default function HomePage() {
  const preview = taskItems.slice(0, 3);
  return (
    <>
      {/* 첫 구역 */}
      <section className="border-b border-line bg-white">
        <Container className="grid items-center gap-10 py-14 md:grid-cols-[1.1fr_1fr] md:py-20">
          <div className="flex flex-col gap-6">
            <div>
              <Chip kind="teal">개발을 몰라도 되는 IT 외주</Chip>
            </div>
            <h1 className="text-[34px] leading-tight font-bold sm:text-[40px]">
              결과물이 다 됐는지,
              <br />
              직접 확인하고 지급하세요
            </h1>
            <p className="text-[17px] text-muted">
              계약할 때 확인 방법을 정하고, 매니저가 먼저 점검합니다.
              의뢰자는 정리된 결과를 보고 지급을 결정합니다.
            </p>
            <div className="flex flex-wrap gap-3">
              <Btn href="/consult">상담 신청하기</Btn>
              <Btn href="/how-it-works" kind="ghost">
                이용방법 보기
              </Btn>
            </div>
          </div>

          <Card className="flex flex-col gap-4 shadow-[0_8px_30px_rgba(27,42,74,0.08)]">
            <div className="flex items-center justify-between gap-3">
              <p className="font-bold">매니저 점검 결과</p>
              <Example />
            </div>
            <ul className="flex flex-col gap-3">
              {preview.map((t) => (
                <li
                  key={t.no}
                  className="flex flex-col gap-1 rounded-lg border border-line p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium">
                      {t.no}. {t.name}
                    </p>
                    <Chip kind="ok">확인됨</Chip>
                  </div>
                  <p className="text-[13px] text-muted">확인 방법: {t.how}</p>
                </li>
              ))}
            </ul>
            <p className="text-[13px] text-muted">
              과업 항목마다 이렇게 확인 방법과 점검 결과가 붙습니다.
            </p>
          </Card>
        </Container>
      </section>

      {/* 걱정 세 가지 */}
      <section>
        <Container className="flex flex-col gap-8 py-14">
          <div>
            <h2 className="text-[26px] font-bold">외주를 맡길 때 걱정되는 세 가지</h2>
            <p className="mt-1 text-muted">ITDA는 이렇게 풉니다.</p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {WORRIES.map((w, i) => (
              <Card key={w.title} className="flex flex-col gap-3">
                <span className="flex size-8 items-center justify-center rounded-full bg-teal-soft text-sm font-bold text-teal">
                  {i + 1}
                </span>
                <h3 className="text-lg font-bold">{w.title}</h3>
                <p className="text-muted">{w.body}</p>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      {/* 이용 흐름 */}
      <section className="border-y border-line bg-white">
        <Container className="flex flex-col gap-8 py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-[26px] font-bold">이렇게 진행됩니다</h2>
              <p className="mt-1 text-muted">
                상담 신청부터 지급까지 여섯 단계입니다.
              </p>
            </div>
            <Btn href="/how-it-works" kind="outline" size="sm">
              자세히 보기
            </Btn>
          </div>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FLOW.map(([title, body], i) => (
              <li key={title} className="flex gap-3 rounded-lg border border-line p-5">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-teal text-[13px] font-bold text-white">
                  {i + 1}
                </span>
                <div>
                  <p className="font-bold">{title}</p>
                  <p className="mt-1 text-sm text-muted">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* 자주 묻는 질문 */}
      <section>
        <Container className="flex flex-col gap-6 py-14">
          <h2 className="text-[26px] font-bold">자주 묻는 질문</h2>
          <div className="flex flex-col gap-3">
            {FAQ.map(([q, a]) => (
              <details
                key={q}
                className="group rounded-lg border border-line bg-white px-6 py-4"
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
      <section className="bg-teal-soft">
        <Container className="flex flex-col items-start justify-between gap-5 py-12 md:flex-row md:items-center">
          <div>
            <h2 className="text-[24px] font-bold">만들고 싶은 것부터 알려 주세요</h2>
            <p className="mt-1 text-muted">
              상담을 신청하면 매니저가 프로젝트를 등록해 드립니다.
            </p>
          </div>
          <Btn href="/consult">상담 신청하기</Btn>
        </Container>
      </section>
    </>
  );
}
