import { Card, CardTitle } from "@/components/ui";
import { getEvents } from "@/lib/projects";

const DAY_TIME = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "long",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** 프로젝트에서 있었던 일을 새것부터 보여 준다. 누가 언제 무엇을 했는지 다툴 일이 없게 남기는 기록이다 */
export async function Timeline({ projectId }: { projectId: string }) {
  const events = await getEvents(projectId);
  return (
    <Card className="flex flex-col gap-4">
      <div>
        <CardTitle>진행 기록</CardTitle>
        <p className="mt-1 text-[13px] text-muted">이 프로젝트에서 있었던 일이 저절로 남습니다.</p>
      </div>
      {events.length === 0 ? (
        <p className="text-sm text-muted">아직 남은 기록이 없습니다.</p>
      ) : (
        <ol className="flex flex-col">
          {events.map((e) => (
            <li key={e.id} className="flex gap-3 border-l-2 border-line py-2 pl-4 text-sm first:pt-0 last:pb-0">
              <div className="min-w-0">
                <p>{e.detail}</p>
                <p className="text-xs text-faint">{DAY_TIME.format(new Date(e.createdAt))}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
