import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Logo } from "./logo";
import { NavLink } from "./nav-link";
import { Container, btnClass } from "./ui";

export type Role = "guest" | "client" | "partner" | "manager";

const MENUS: Record<Role, { href: string; label: string }[]> = {
  // 상담 신청은 오른쪽의 버튼으로 따로 둔다
  guest: [
    { href: "/projects", label: "프로젝트 찾기" },
    { href: "/how-it-works", label: "이용방법" },
  ],
  client: [
    { href: "/client/projects", label: "내 프로젝트" },
    { href: "/consult", label: "상담 신청" },
    { href: "/how-it-works", label: "이용방법" },
  ],
  partner: [
    { href: "/projects", label: "프로젝트 찾기" },
    { href: "/partner/progress", label: "진행 중인 프로젝트" },
    { href: "/how-it-works", label: "이용방법" },
  ],
  manager: [
    { href: "/manager/register", label: "프로젝트 등록" },
    { href: "/manager/review", label: "점검할 프로젝트" },
  ],
};

const ROLE_NAME: Record<Exclude<Role, "guest">, string> = {
  client: "의뢰자",
  partner: "수행자",
  manager: "매니저",
};

/**
 * 위쪽 메뉴. 모든 화면에서 첫 화면과 같은 어두운 바탕을 쓴다.
 * landing: 첫 화면용. 화면 위에 떠 있고, 3D 장면 위에서는 바탕이 투명해진다(landing.css)
 */
function Header({ role, landing = false }: { role: Role; landing?: boolean }) {
  return (
    <header
      className={
        landing
          ? "landing-header fixed inset-x-0 top-0 z-20 border-b border-white/10 bg-ink text-white"
          : "sticky top-0 z-20 border-b border-white/10 bg-ink text-white"
      }
      data-dark={landing ? "true" : undefined}
    >
      <Container className="flex h-16 items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-8">
          <Link href="/" aria-label="ITDA 첫 화면" className="shrink-0">
            <Logo inverse />
          </Link>
          <nav aria-label="주 메뉴" className="hidden items-center gap-7 md:flex">
            <Suspense fallback={null}>
              {MENUS[role].map((m) => (
                <NavLink key={m.href} {...m} />
              ))}
            </Suspense>
          </nav>
        </div>
        <div className="flex shrink-0 items-center gap-3 text-sm">
          {role === "guest" ? (
            <>
              <Link href="/login" className="text-white/80 hover:text-white">
                로그인
              </Link>
              {/* 방문자가 할 일은 상담 신청 하나다. 회원가입은 로그인 화면에서 이어진다 */}
              <Link href="/consult" className={btnClass("inverse", "sm")}>
                상담 신청
              </Link>
            </>
          ) : (
            <>
              <span className="rounded bg-white/10 px-2 py-0.5 text-xs font-medium whitespace-nowrap text-teal-inv">
                {ROLE_NAME[role]}
              </span>
              <Link href="/" className="text-mist hover:text-white">
                나가기
              </Link>
            </>
          )}
        </div>
      </Container>
      <nav
        aria-label="주 메뉴(좁은 화면)"
        className="flex gap-5 overflow-x-auto border-t border-white/10 px-5 py-2.5 md:hidden"
      >
        <Suspense fallback={null}>
          {MENUS[role].map((m) => (
            <NavLink key={m.href} {...m} />
          ))}
        </Suspense>
      </nav>
    </header>
  );
}

const SCREENS: { title: string; links: [string, string][] }[] = [
  {
    title: "공통",
    links: [
      ["/", "메인"],
      ["/how-it-works", "이용방법"],
      ["/consult", "상담 신청"],
      ["/login", "로그인"],
    ],
  },
  {
    title: "의뢰자",
    links: [
      ["/client/projects", "내 프로젝트"],
      ["/client/applicants", "추천 지원자 비교"],
      ["/client/contract", "계약: 확인 방법"],
      ["/client/progress", "프로젝트 진행"],
      ["/client/report", "완료 보고"],
      ["/client/review", "점검 결과"],
      ["/client/payment", "지급 결정"],
    ],
  },
  {
    title: "수행자",
    links: [
      ["/projects", "프로젝트 찾기"],
      ["/projects/order-site", "공고 상세"],
      ["/partner/apply", "지원하기"],
      ["/partner/progress", "진행·확인 요청"],
    ],
  },
  {
    title: "매니저",
    links: [
      ["/manager/register", "프로젝트 등록"],
      ["/manager/review", "항목별 점검"],
    ],
  },
];

function Footer() {
  return (
    <footer className="mt-auto border-t border-white/10 bg-ink text-white">
      <Container className="flex flex-col gap-8 py-10">
        <div className="flex flex-col gap-2">
          <Logo inverse height={22} />
          <p className="text-sm text-white/70">
            개발을 몰라도 결과물을 확인하고 지급하는 IT 외주 플랫폼
          </p>
        </div>
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          {SCREENS.map((g) => (
            <div key={g.title} className="flex flex-col gap-2 text-sm">
              <p className="font-bold text-teal-inv">{g.title} 화면</p>
              {g.links.map(([href, label]) => (
                <Link key={href} href={href} className="text-white/80 hover:text-white">
                  {label}
                </Link>
              ))}
            </div>
          ))}
        </div>
        <p className="border-t border-white/15 pt-5 text-xs text-white/60">
          준비 중인 화면입니다. 화면에 나오는 프로젝트, 금액, 업체는 예시입니다.
        </p>
      </Container>
    </footer>
  );
}

export function Shell({
  role,
  landing = false,
  children,
}: {
  role: Role;
  landing?: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <Header role={role} landing={landing} />
      {/* 제목 띠의 바탕이 화면 양끝까지 가도 가로 스크롤이 생기지 않게 한다 */}
      <main className="flex-1 overflow-x-clip">{children}</main>
      <Footer />
    </>
  );
}
