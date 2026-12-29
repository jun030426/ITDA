import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { getViewer } from "@/lib/auth";
import { logout } from "@/lib/auth-actions";
import { ROLE_HOME, ROLE_NAME, rolesFor, type MemberRole } from "@/lib/roles";
import { Logo } from "./logo";
import { NavLink } from "./nav-link";
import { Container, btnClass } from "./ui";

export type Role = "guest" | MemberRole;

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
  // 대표자는 매니저가 하는 일을 다 하고, 매니저 계정도 만든다
  owner: [
    { href: "/manager/register", label: "프로젝트 등록" },
    { href: "/manager/review", label: "점검할 프로젝트" },
    { href: "/owner/managers", label: "매니저 계정" },
  ],
};

function Menu({ role }: { role: Role }) {
  return MENUS[role].map((m) => <NavLink key={m.href} {...m} />);
}

/** 로그인한 사람의 권한에 맞는 메뉴. 로그인하지 않았으면 방문자 메뉴 */
async function ViewerMenu() {
  const viewer = await getViewer();
  return <Menu role={viewer?.role ?? "guest"} />;
}

/**
 * 메뉴 자리. 처음에는 이 화면 묶음의 기본 메뉴를 보여 주고, 로그인 상태를 읽으면 바꾼다.
 * 바깥 Suspense는 주소를 읽는 NavLink 때문에 둔다.
 */
function MenuSlot({ role }: { role: Role }) {
  return (
    <Suspense fallback={null}>
      <Suspense fallback={<Menu role={role} />}>
        <ViewerMenu />
      </Suspense>
    </Suspense>
  );
}

function RoleChip({ role }: { role: MemberRole }) {
  return (
    <span className="rounded bg-white/10 px-2 py-0.5 text-xs font-medium whitespace-nowrap text-teal-inv">
      {ROLE_NAME[role]}
    </span>
  );
}

function GuestActions() {
  return (
    <>
      <Link href="/login" className="text-white/80 hover:text-white">
        로그인
      </Link>
      {/* 방문자가 할 일은 상담 신청 하나다. 회원가입은 로그인 화면에서 이어진다 */}
      <Link href="/consult" className={btnClass("inverse", "sm")}>
        상담 신청
      </Link>
    </>
  );
}

/** 오른쪽 위. 로그인했으면 권한·이름·로그아웃, 아니면 로그인·상담 신청 */
async function ViewerActions() {
  const viewer = await getViewer();
  if (!viewer) return <GuestActions />;
  return (
    <>
      <RoleChip role={viewer.role} />
      <Link
        href={ROLE_HOME[viewer.role]}
        className="hidden max-w-[180px] truncate text-white/80 hover:text-white lg:inline"
      >
        {viewer.name ?? viewer.email}
      </Link>
      <form action={logout}>
        <button type="submit" className="cursor-pointer whitespace-nowrap text-mist hover:text-white">
          로그아웃
        </button>
      </form>
    </>
  );
}

/**
 * 권한이 필요한 화면 묶음의 두 번째 문. 첫 번째 문은 proxy.ts다.
 * 로그인하지 않았거나 권한이 맞지 않으면 다른 화면으로 보낸다.
 */
async function Guard({ section }: { section: MemberRole }) {
  const needs = rolesFor(`/${section}`);
  if (!needs) return null;
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  if (!needs.includes(viewer.role)) {
    redirect(`/forbidden?need=${needs[0]}&home=${encodeURIComponent(ROLE_HOME[viewer.role])}`);
  }
  return null;
}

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
            <MenuSlot role={role} />
          </nav>
        </div>
        <div className="flex shrink-0 items-center gap-3 text-sm">
          <Suspense fallback={role === "guest" ? <GuestActions /> : <RoleChip role={role} />}>
            <ViewerActions />
          </Suspense>
        </div>
      </Container>
      <nav
        aria-label="주 메뉴(좁은 화면)"
        className="flex gap-5 overflow-x-auto border-t border-white/10 px-5 py-2.5 md:hidden"
      >
        <MenuSlot role={role} />
      </nav>
    </header>
  );
}

type ScreenGroup = { title: string; links: [string, string][] };

const COMMON: ScreenGroup = {
  title: "둘러보기",
  links: [
    ["/", "메인"],
    ["/how-it-works", "이용방법"],
    ["/projects", "프로젝트 찾기"],
    ["/consult", "상담 신청"],
  ],
};

const ACCOUNT: ScreenGroup = {
  title: "계정",
  links: [
    ["/login", "로그인"],
    ["/signup", "회원가입"],
  ],
};

const MANAGER_SCREENS: ScreenGroup = {
  title: "매니저 화면",
  links: [
    ["/manager/register", "프로젝트 등록"],
    ["/manager/review", "항목별 점검"],
  ],
};

/** 권한마다 아래쪽에 보여 주는 화면 목록. 들어갈 수 있는 화면만 넣는다 */
const SCREENS: Record<Role, ScreenGroup[]> = {
  guest: [COMMON, ACCOUNT],
  client: [
    COMMON,
    {
      title: "의뢰자 화면",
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
  ],
  partner: [
    COMMON,
    {
      title: "수행자 화면",
      links: [
        ["/projects/order-site", "공고 상세"],
        ["/partner/apply", "지원하기"],
        ["/partner/progress", "진행·확인 요청"],
      ],
    },
  ],
  manager: [COMMON, MANAGER_SCREENS],
  owner: [
    COMMON,
    MANAGER_SCREENS,
    { title: "대표자 화면", links: [["/owner/managers", "매니저 계정"]] },
  ],
};

function ScreenLinks({ role }: { role: Role }) {
  return SCREENS[role].map((g) => (
    <div key={g.title} className="flex flex-col gap-2 text-sm">
      <p className="font-bold text-teal-inv">{g.title}</p>
      {g.links.map(([href, label]) => (
        <Link key={href} href={href} className="text-white/80 hover:text-white">
          {label}
        </Link>
      ))}
    </div>
  ));
}

async function ViewerScreenLinks() {
  const viewer = await getViewer();
  return <ScreenLinks role={viewer?.role ?? "guest"} />;
}

function Footer({ role }: { role: Role }) {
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
          <Suspense fallback={<ScreenLinks role={role} />}>
            <ViewerScreenLinks />
          </Suspense>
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
      {role !== "guest" ? (
        <Suspense fallback={null}>
          <Guard section={role} />
        </Suspense>
      ) : null}
      <Header role={role} landing={landing} />
      {/* 제목 띠의 바탕이 화면 양끝까지 가도 가로 스크롤이 생기지 않게 한다 */}
      <main className="flex-1 overflow-x-clip">{children}</main>
      <Footer role={role} />
    </>
  );
}
