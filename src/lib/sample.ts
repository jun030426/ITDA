/**
 * 화면에 보여 주는 예시 자료.
 * 실제 거래가 아니다. 화면에서는 항상 "예시" 표시와 함께 쓴다.
 * 금액과 날짜는 정해진 값이 없어 자리 표시(000, 00)로 둔다.
 */

export type CheckResult = "pass" | "check";

export type TaskItem = {
  no: number;
  name: string;
  /** 계약할 때 정한, 개발을 몰라도 할 수 있는 확인 방법 */
  how: string;
  /** 매니저가 먼저 점검한 결과 */
  result: CheckResult;
  /** 매니저가 의뢰자에게 남긴 말 */
  note: string;
};

export const project = {
  name: "온라인 주문 사이트 만들기",
  client: "ab****",
  partner: "업체 A",
  amount: "000만 원",
  period: "00일",
  start: "0000-00-00",
  summary:
    "손님이 상품을 보고 주문할 수 있고, 사장님이 상품을 직접 올리고 주문을 확인하는 사이트.",
};

export const taskItems: TaskItem[] = [
  {
    no: 1,
    name: "회원가입과 로그인",
    how: "시험 계정으로 가입한 뒤 다시 로그인해 본다",
    result: "pass",
    note: "가입, 로그아웃, 다시 로그인까지 됐습니다.",
  },
  {
    no: 2,
    name: "상품 등록",
    how: "상품 하나를 등록하고 목록에 나오는지 본다",
    result: "pass",
    note: "등록한 상품이 목록 맨 위에 보였습니다.",
  },
  {
    no: 3,
    name: "상품 목록과 검색",
    how: "상품 이름으로 검색해 그 상품이 나오는지 본다",
    result: "pass",
    note: "이름 일부만 넣어도 상품이 나왔습니다.",
  },
  {
    no: 4,
    name: "장바구니",
    how: "상품 두 개를 담고 수량을 바꿔 합계가 맞는지 본다",
    result: "pass",
    note: "수량을 바꾸면 합계가 바로 바뀌었습니다.",
  },
  {
    no: 5,
    name: "주문하기",
    how: "시험 상품을 주문하고 주문 완료 화면이 뜨는지 본다",
    result: "pass",
    note: "주문 완료 화면과 주문 번호가 나왔습니다.",
  },
  {
    no: 6,
    name: "주문 내역 보기",
    how: "방금 한 주문이 내 주문 내역에 보이는지 본다",
    result: "pass",
    note: "방금 한 주문이 맨 위에 보였습니다.",
  },
  {
    no: 7,
    name: "관리자 주문 확인",
    how: "관리자 화면에서 새 주문이 보이고 상태를 바꿀 수 있는지 본다",
    result: "check",
    note: "새 주문은 보입니다. 상태를 바꾸고 저장하면 처음 상태로 돌아갑니다.",
  },
  {
    no: 8,
    name: "휴대폰 화면",
    how: "휴대폰으로 열어 주문 버튼까지 눌러 본다",
    result: "pass",
    note: "휴대폰에서 주문 완료까지 됐습니다.",
  },
];

export const passCount = taskItems.filter((t) => t.result === "pass").length;
export const checkCount = taskItems.length - passCount;

export const applicants = [
  {
    name: "업체 A",
    kind: "법인",
    amount: "000만 원",
    period: "00일",
    similar: "주문 사이트 제작 경험 있음",
    answer: "8개 항목 모두 확인 방법대로 보여 줄 수 있다고 답함",
  },
  {
    name: "업체 B",
    kind: "개인",
    amount: "000만 원",
    period: "00일",
    similar: "예약 사이트 제작 경험 있음",
    answer: "7번 항목은 확인 방법을 바꾸자고 제안함",
  },
  {
    name: "업체 C",
    kind: "법인",
    amount: "000만 원",
    period: "00일",
    similar: "쇼핑몰 관리자 화면 제작 경험 있음",
    answer: "8개 항목 모두 확인 방법대로 보여 줄 수 있다고 답함",
  },
];

export const listings = [
  {
    id: "sample",
    status: "모집 중",
    title: "온라인 주문 사이트 만들기",
    amount: "000만 원",
    period: "00일",
    tags: ["웹", "주문", "관리자 화면"],
    items: 8,
    deadline: "마감 0일 전",
    applicants: "지원 0곳",
  },
  {
    id: "sample",
    status: "모집 중",
    title: "학원 수업 예약 사이트 만들기",
    amount: "000만 원",
    period: "00일",
    tags: ["웹", "예약"],
    items: 6,
    deadline: "마감 0일 전",
    applicants: "지원 0곳",
  },
  {
    id: "sample",
    status: "모집 중",
    title: "매장 소개 사이트와 문의 받기",
    amount: "000만 원",
    period: "00일",
    tags: ["웹", "문의"],
    items: 4,
    deadline: "마감 0일 전",
    applicants: "지원 0곳",
  },
];

/** 정해진 거래 조건. 사업계획서(2026-12-28 확정) 기준 */
export const terms = {
  fee: "수수료 15%는 수행자가 부담합니다.",
  vat: "부가세 10%는 의뢰자가 부담합니다.",
  recommend: "매니저가 2~4곳을 추천합니다.",
  checkDays: "확인 기한은 10일이고 계약서에 적습니다.",
  handover: "소스코드와 계정은 마지막 지급 승인 뒤에 넘겨받습니다.",
  delay: "의뢰자 확인이 늦어지면 늦은 날수만큼 납기가 늘어납니다.",
};
