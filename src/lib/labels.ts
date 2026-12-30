/** 화면(브라우저)에서도 쓰는 이름표. 서버에서만 도는 코드를 끌고 오지 않도록 따로 둔다 */

export type ConsultStatus = "new" | "contacted" | "registered" | "closed";

export const CONSULT_STATUS_NAME: Record<ConsultStatus, string> = {
  new: "새 신청",
  contacted: "연락함",
  registered: "프로젝트 등록함",
  closed: "닫음",
};

export const MEMBER_KINDS = ["개인", "개인사업자", "법인"] as const;
