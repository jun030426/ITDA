import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActionButton } from "@/components/action-button";
import { Card, PageBody, PageTitle } from "@/components/ui";
import { getViewer } from "@/lib/auth";
import { openNotice, readAllNotices } from "@/lib/project-actions";
import { getNotices } from "@/lib/projects";

export const metadata: Metadata = { title: "알림" };

const DAY_TIME = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "long",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/**
 * 알림 화면.
 * 눈이 가는 순서: ① 읽지 않은 알림(진한 글씨와 점) → ② 누르면 그 일을 하는 화면으로 간다.
 */
async function Notices() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/notifications");
  const notices = await getNotices();
  if (notices === null) {
    return <Card className="text-sm text-danger">알림을 불러오지 못했습니다. 잠시 뒤에 다시 열어 주세요.</Card>;
  }
  if (notices.length === 0) {
    return (
      <Card>
        <p className="text-lg font-bold">아직 알림이 없습니다</p>
        <p className="mt-1 text-sm text-muted">프로젝트에서 내가 볼 일이 생기면 여기에 나타납니다.</p>
      </Card>
    );
  }
  const unread = notices.filter((n) => !n.read).length;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          읽지 않은 알림 <span className={`font-bold ${unread > 0 ? "text-teal" : "text-navy"}`}>{unread}개</span>
        </p>
        {unread > 0 ? (
          <ActionButton action={readAllNotices} fields={{}} pendingLabel="바꾸는 중" kind="ghost" size="sm" block={false}>
            모두 읽음으로
          </ActionButton>
        ) : null}
      </div>
      <ul className="flex flex-col gap-2.5">
        {notices.map((n) => (
          <li key={n.id}>
            <form action={openNotice}>
              <input type="hidden" name="id" value={n.id} />
              <button
                type="submit"
                className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border px-5 py-4 text-left transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal ${
                  n.read ? "border-line bg-white text-muted" : "border-teal/40 bg-white text-navy"
                }`}
              >
                <span
                  aria-hidden
                  className={`mt-2 size-2 shrink-0 rounded-full ${n.read ? "bg-transparent" : "bg-teal"}`}
                />
                <span className="min-w-0 flex-1">
                  <span className={`block ${n.read ? "" : "font-bold"}`}>{n.title}</span>
                  <span className="mt-0.5 block text-xs text-faint">
                    {DAY_TIME.format(new Date(n.createdAt))}
                    {n.read ? " · 읽음" : ""}
                  </span>
                </span>
                <span aria-hidden className="shrink-0 text-sm text-faint">
                  열기 →
                </span>
              </button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function NotificationsPage() {
  return (
    <PageBody>
      <PageTitle title="알림" sub="프로젝트에서 내가 볼 일이 생기면 여기에 모입니다." />
      <Suspense fallback={<p className="text-sm text-muted">불러오는 중…</p>}>
        <Notices />
      </Suspense>
    </PageBody>
  );
}
