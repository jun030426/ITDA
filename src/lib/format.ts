/** 화면에 숫자와 날짜를 적는 방법을 한곳에 모은다 */

/** 만 원 단위 금액. 1450 → "1,450만 원" */
export function money(manwon: number) {
  return `${manwon.toLocaleString("ko-KR")}만 원`;
}

export function days(n: number) {
  return `${n}일`;
}

const MONTH_DAY = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "long",
  day: "numeric",
});

const FULL_DAY = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "long",
  day: "numeric",
});

/** "12월 22일". 날짜만 있는 값(2027-01-11)과 시각이 있는 값 모두 받는다 */
export function monthDay(value: string) {
  return MONTH_DAY.format(toDate(value));
}

/** "2027년 1월 11일" */
export function fullDay(value: string) {
  return FULL_DAY.format(toDate(value));
}

/** 날짜만 있는 값은 한국 시각의 그날로 읽는다 */
function toDate(value: string) {
  return new Date(value.length === 10 ? `${value}T00:00:00+09:00` : value);
}

/** 오늘 날짜(한국 시각). "2026-12-30" */
export function todayKst() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
}

/** 오늘부터 그날까지 남은 날. 지났으면 음수 */
export function daysUntil(date: string, today = todayKst()) {
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 주소로 받은 값이 DB의 아이디 모양인지 */
export function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID_RE.test(v);
}
