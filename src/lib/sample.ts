/**
 * 화면에 보여 주는 예시 자료.
 * 실제 거래가 아니다. 화면에서는 항상 "예시" 표시와 함께 쓴다.
 * 공고, 금액, 기간, 날짜, 아이디는 실제처럼 보이도록 지어낸 값이다(2026-12-29, 오준혁 요청).
 * 사업계획서에서 정해지지 않은 것(비용·기간 범위, 지급 단계 수와 비율)의 근거로 쓰지 않는다.
 * 의뢰자와 수행자는 실제 업체 이름과 겹치지 않도록 가린 아이디로만 적는다.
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
  partner: "so****",
  amount: "1,450만 원",
  period: "60일",
  start: "2027-01-11",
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
    name: "so****",
    kind: "법인",
    amount: "1,450만 원",
    period: "60일",
    similar: "주문 사이트 제작 경험 있음",
    allOk: true,
    answer: "8개 항목 모두 확인 방법대로 보여 줄 수 있다고 답함",
  },
  {
    name: "de****",
    kind: "개인",
    amount: "1,280만 원",
    period: "70일",
    similar: "예약 사이트 제작 경험 있음",
    allOk: false,
    answer: "7번 항목은 확인 방법을 바꾸자고 제안함",
  },
  {
    name: "ha****",
    kind: "법인",
    amount: "1,620만 원",
    period: "55일",
    similar: "쇼핑몰 관리자 화면 제작 경험 있음",
    allOk: true,
    answer: "8개 항목 모두 확인 방법대로 보여 줄 수 있다고 답함",
  },
];

/* ---------- 공고 목록 ---------- */

export const CATEGORIES = ["웹", "앱", "업무 프로그램"] as const;
export type Category = (typeof CATEGORIES)[number];

export type Listing = {
  /** 주소에 쓰는 이름. /projects/[id] */
  id: string;
  open: boolean;
  category: Category;
  title: string;
  /** 매니저가 상담한 뒤 정리한 설명 */
  summary: string;
  /** 가린 아이디와 의뢰자 구분 */
  client: string;
  clientKind: string;
  amount: string;
  period: string;
  start: string;
  registered: string;
  /** 모집 중이면 "마감 0일 전", 끝났으면 "모집 마감" */
  deadline: string;
  applicants: number;
  tags: string[];
  /** 과업 항목과, 개발을 몰라도 할 수 있는 확인 방법 */
  tasks: { name: string; how: string }[];
};

export const listings: Listing[] = [
  {
    id: "order-site",
    open: true,
    category: "웹",
    title: project.name,
    summary: project.summary,
    client: project.client,
    clientKind: "개인사업자",
    amount: project.amount,
    period: project.period,
    start: project.start,
    registered: "12월 22일",
    deadline: "마감 5일 전",
    applicants: 6,
    tags: ["주문", "관리자 화면", "휴대폰 화면"],
    tasks: taskItems.map(({ name, how }) => ({ name, how })),
  },
  {
    id: "academy-booking",
    open: true,
    category: "웹",
    title: "학원 수업 예약 사이트 만들기",
    summary:
      "학부모가 수업 시간표를 보고 빈자리를 예약하고, 원장님이 예약 현황을 한눈에 보는 사이트. 지금은 전화와 메신저로 예약을 받고 있습니다.",
    client: "hy****",
    clientKind: "개인사업자",
    amount: "980만 원",
    period: "45일",
    start: "2027-01-18",
    registered: "12월 24일",
    deadline: "마감 8일 전",
    applicants: 3,
    tags: ["예약", "문자 알림", "관리자 화면"],
    tasks: [
      { name: "수업 시간표 보기", how: "휴대폰으로 열어 이번 주 시간표와 남은 자리가 보이는지 본다" },
      { name: "수업 예약", how: "시험 계정으로 빈자리를 예약하고 남은 자리가 하나 줄어드는지 본다" },
      { name: "예약 취소", how: "방금 한 예약을 취소하고 자리가 다시 늘어나는지 본다" },
      { name: "예약 알림 문자", how: "예약을 하면 내 휴대폰으로 문자가 오는지 본다" },
      { name: "원장 예약 현황", how: "관리자 화면에서 날짜를 고르면 그날 예약한 사람이 보이는지 본다" },
      { name: "수업 추가와 수정", how: "관리자 화면에서 수업을 하나 만들고 시간표에 나오는지 본다" },
    ],
  },
  {
    id: "shop-intro",
    open: true,
    category: "웹",
    title: "매장 소개 사이트와 문의 받기",
    summary:
      "매장 위치, 메뉴, 가격을 보여 주고 단체 주문 문의를 받는 사이트. 메뉴와 가격은 사장님이 직접 고칠 수 있어야 합니다.",
    client: "ca****",
    clientKind: "개인사업자",
    amount: "320만 원",
    period: "21일",
    start: "2027-01-06",
    registered: "12월 26일",
    deadline: "마감 3일 전",
    applicants: 9,
    tags: ["소개", "문의", "휴대폰 화면"],
    tasks: [
      { name: "매장 소개 화면", how: "사이트를 열어 위치, 영업시간, 메뉴가 보이는지 본다" },
      { name: "메뉴와 가격 고치기", how: "관리자 화면에서 가격 하나를 바꾸고 사이트에 바로 바뀌는지 본다" },
      { name: "문의 남기기", how: "문의를 하나 남기고 사장님 이메일로 오는지 본다" },
      { name: "휴대폰 화면", how: "휴대폰으로 열어 글자가 잘리지 않고 문의까지 되는지 본다" },
    ],
  },
  {
    id: "banchan-app",
    open: true,
    category: "앱",
    title: "반찬가게 정기배송 앱 만들기",
    summary:
      "손님이 반찬을 골라 매주 받을 요일을 정하고 결제하는 앱. 안드로이드와 아이폰 모두 필요하고, 가게에서는 그날 보낼 주문 목록을 봅니다.",
    client: "mi****",
    clientKind: "법인",
    amount: "2,800만 원",
    period: "90일",
    start: "2027-02-01",
    registered: "12월 19일",
    deadline: "마감 11일 전",
    applicants: 4,
    tags: ["정기배송", "결제", "안드로이드·아이폰"],
    tasks: [
      { name: "회원가입과 로그인", how: "시험 계정으로 가입한 뒤 앱을 껐다 켜도 로그인이 유지되는지 본다" },
      { name: "반찬 고르기", how: "반찬 세 가지를 담고 합계가 맞는지 본다" },
      { name: "정기배송 신청", how: "받을 요일을 고르고 신청하면 다음 배송일이 보이는지 본다" },
      { name: "배송 요일 바꾸기", how: "요일을 바꾸면 다음 배송일이 함께 바뀌는지 본다" },
      { name: "결제", how: "시험 결제를 하고 결제 내역에 금액이 맞게 나오는지 본다" },
      { name: "가게 주문 목록", how: "가게 화면에서 오늘 보낼 주문이 주소와 함께 보이는지 본다" },
      { name: "배송 알림", how: "가게에서 '배송 출발'을 누르면 손님 휴대폰에 알림이 오는지 본다" },
    ],
  },
  {
    id: "stock-tool",
    open: true,
    category: "업무 프로그램",
    title: "창고 재고 관리 프로그램 만들기",
    summary:
      "엑셀로 적던 입고와 출고 기록을 직원 여러 명이 함께 쓰는 프로그램으로 바꿉니다. 재고가 모자라면 담당자에게 알려 줘야 합니다.",
    client: "da****",
    clientKind: "법인",
    amount: "1,900만 원",
    period: "75일",
    start: "2027-01-25",
    registered: "12월 23일",
    deadline: "마감 9일 전",
    applicants: 2,
    tags: ["재고", "엑셀", "직원 계정"],
    tasks: [
      { name: "입고 등록", how: "물건 10개를 입고로 적고 재고가 10개 늘어나는지 본다" },
      { name: "출고 등록", how: "물건 3개를 출고로 적고 재고가 3개 줄어드는지 본다" },
      { name: "재고 조회", how: "물건 이름으로 찾아 지금 재고와 최근 기록이 보이는지 본다" },
      { name: "재고 부족 알림", how: "기준 수량 아래로 출고하면 담당자 이메일로 알림이 오는지 본다" },
      { name: "엑셀로 내려받기", how: "이번 달 기록을 내려받아 엑셀에서 열리는지 본다" },
      { name: "직원 계정과 권한", how: "직원 계정으로 들어가면 기록은 되고 삭제는 안 되는지 본다" },
    ],
  },
  {
    id: "dental-reserve",
    open: true,
    category: "웹",
    title: "치과 진료 예약과 문자 알림",
    summary:
      "환자가 휴대폰으로 진료 시간을 예약하고, 전날 문자로 알려 주는 사이트. 접수 직원이 예약을 옮기거나 취소할 수 있어야 합니다.",
    client: "se****",
    clientKind: "개인사업자",
    amount: "1,200만 원",
    period: "50일",
    start: "2027-01-20",
    registered: "12월 27일",
    deadline: "마감 12일 전",
    applicants: 1,
    tags: ["예약", "문자 알림"],
    tasks: [
      { name: "진료 예약", how: "휴대폰으로 날짜와 시간을 골라 예약하고 완료 화면이 뜨는지 본다" },
      { name: "같은 시간 겹침 막기", how: "이미 찬 시간을 고르면 예약이 안 되는지 본다" },
      { name: "전날 알림 문자", how: "내일 날짜로 시험 예약을 하고 문자가 오는지 본다" },
      { name: "예약 옮기기와 취소", how: "접수 화면에서 예약을 다른 시간으로 옮기고 환자 화면에도 바뀌는지 본다" },
      { name: "하루 예약표", how: "접수 화면에서 오늘 예약이 시간 순서로 보이는지 본다" },
    ],
  },
  {
    id: "survey-site",
    open: true,
    category: "웹",
    title: "연구 과제 설문 수집 사이트",
    summary:
      "연구 참여자가 동의서를 읽고 설문에 답하는 사이트. 한 사람이 두 번 답하지 못하게 하고, 응답은 엑셀로 내려받습니다. 연구 과제 예산으로 진행합니다.",
    client: "la****",
    clientKind: "대학 연구실",
    amount: "750만 원",
    period: "30일",
    start: "2027-01-13",
    registered: "12월 28일",
    deadline: "마감 6일 전",
    applicants: 2,
    tags: ["설문", "연구 과제", "엑셀"],
    tasks: [
      { name: "동의서 확인", how: "동의에 체크하지 않으면 설문으로 넘어가지 않는지 본다" },
      { name: "설문 응답", how: "휴대폰으로 끝까지 답하고 제출 완료 화면이 뜨는지 본다" },
      { name: "중복 응답 막기", how: "같은 휴대폰 번호로 다시 답하려 하면 막히는지 본다" },
      { name: "응답 내려받기", how: "관리자 화면에서 응답을 내려받아 엑셀에서 열리는지 본다" },
      { name: "응답 수 보기", how: "관리자 화면에서 오늘까지 모인 응답 수가 보이는지 본다" },
    ],
  },
  {
    id: "gym-member",
    open: false,
    category: "업무 프로그램",
    title: "헬스장 회원 관리와 출석 체크",
    summary:
      "회원권 기간과 출석을 관리하는 프로그램. 입구 태블릿에서 휴대폰 번호 뒷자리로 출석하고, 만료가 가까운 회원을 따로 봅니다.",
    client: "fi****",
    clientKind: "개인사업자",
    amount: "1,600만 원",
    period: "60일",
    start: "2027-01-04",
    registered: "12월 12일",
    deadline: "모집 마감",
    applicants: 7,
    tags: ["회원 관리", "출석", "태블릿"],
    tasks: [
      { name: "회원 등록", how: "회원 한 명을 등록하고 회원 목록에 나오는지 본다" },
      { name: "회원권 기간", how: "3개월 회원권을 넣으면 끝나는 날이 맞게 나오는지 본다" },
      { name: "출석 체크", how: "태블릿에서 번호 뒷자리를 넣고 출석 기록이 남는지 본다" },
      { name: "만료 예정 회원", how: "끝나는 날이 7일 안인 회원만 모아서 보이는지 본다" },
      { name: "만료 안내 문자", how: "만료 예정 회원에게 문자를 보내고 내 휴대폰으로 오는지 본다" },
      { name: "월별 출석 현황", how: "이번 달 날짜별 출석 수가 표로 보이는지 본다" },
    ],
  },
  {
    id: "club-renewal",
    open: false,
    category: "웹",
    title: "동호회 홈페이지 새로 만들기",
    summary:
      "오래된 동호회 홈페이지를 휴대폰에서도 잘 보이게 새로 만듭니다. 공지, 모임 일정, 사진 게시판이 필요하고 기존 글은 옮겨야 합니다.",
    client: "ru****",
    clientKind: "단체",
    amount: "550만 원",
    period: "30일",
    start: "2027-01-04",
    registered: "12월 10일",
    deadline: "모집 마감",
    applicants: 5,
    tags: ["게시판", "일정", "자료 옮기기"],
    tasks: [
      { name: "공지 올리기", how: "운영진 계정으로 공지를 올리고 첫 화면에 보이는지 본다" },
      { name: "모임 일정", how: "일정을 하나 넣고 달력에 나오는지 본다" },
      { name: "사진 게시판", how: "휴대폰으로 사진 세 장을 올리고 잘 보이는지 본다" },
      { name: "기존 글 옮기기", how: "옛 홈페이지의 공지 다섯 개를 골라 새 홈페이지에 그대로 있는지 본다" },
      { name: "휴대폰 화면", how: "휴대폰으로 열어 메뉴와 글이 잘리지 않는지 본다" },
    ],
  },
];

export const openCount = listings.filter((l) => l.open).length;

/** 정해진 거래 조건. 사업계획서(2026-12-28 확정) 기준 */
export const terms = {
  fee: "수수료 15%는 수행자가 부담합니다.",
  vat: "부가세 10%는 의뢰자가 부담합니다.",
  recommend: "매니저가 2~4곳을 추천합니다.",
  checkDays: "확인 기한은 10일이고 계약서에 적습니다.",
  handover: "소스코드와 계정은 마지막 지급 승인 뒤에 넘겨받습니다.",
  delay: "의뢰자 확인이 늦어지면 늦은 날수만큼 납기가 늘어납니다.",
};
