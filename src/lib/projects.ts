import { cacheLife, cacheTag } from "next/cache";
import { CONSULT_STATUS_NAME, type ConsultStatus } from "./labels";
import { days, daysUntil, isUuid, money, monthDay, todayKst } from "./format";
import { getSupabase } from "./supabase";
import { createClient } from "./supabase/server";

/**
 * 프로젝트를 DB에서 읽는 곳.
 * 누구나 보는 공고(목록·상세·첫 화면)는 로그인 없이 읽고 잠깐 기억해 둔다.
 * 로그인한 사람의 화면은 그 사람의 로그인으로 읽는다. 무엇이 보이는지는 DB 규칙이 정한다.
 */

export const CATEGORIES = ["웹", "앱", "업무 프로그램"] as const;

export type ProjectStatus =
  | "pending_client"
  | "open"
  | "closed"
  | "recommended"
  | "in_progress"
  | "reported"
  | "done";

export type TaskState = "working" | "checking" | "done";
export type CheckResult = "pass" | "check";

/* ---------- 누구나 보는 공고 ---------- */

export type Listing = {
  id: string;
  open: boolean;
  /** 예시 공고. 화면에 "예시"라고 표시하고 지원을 받지 않는다 */
  isSample: boolean;
  category: string;
  title: string;
  summary: string;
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
  tasks: { no: number; name: string; how: string }[];
  /** 지급 단계. 나누지 않았으면 한 줄 */
  stages: Stage[];
};

/** 지급 단계. percent는 계약 금액 가운데 이 단계에서 지급하는 비율 */
export type Stage = { no: number; name: string; percent: number };

type TaskRow = { id?: string; no: number; name: string; how: string };

type ListingRow = {
  id: string;
  created_at: string;
  status: ProjectStatus;
  is_sample: boolean;
  category: string;
  title: string;
  summary: string;
  tags: string[] | null;
  amount_manwon: number;
  period_days: number;
  start_date: string | null;
  deadline: string | null;
  sample_days_left: number | null;
  applicant_count: number;
  client_label: string;
  client_kind: string;
  project_tasks: TaskRow[] | null;
  project_stages: Stage[] | null;
};

const LISTING_SELECT =
  "id, created_at, status, is_sample, category, title, summary, tags, amount_manwon, period_days, start_date, deadline, sample_days_left, applicant_count, client_label, client_kind, project_tasks!project_tasks_project_id_fkey(no, name, how), project_stages!project_stages_project_id_fkey(no, name, percent)";

/** 마감까지 남은 날. 마감일이 없으면 null */
function daysLeft(r: Pick<ListingRow, "is_sample" | "sample_days_left" | "deadline">, today: string) {
  if (r.is_sample) return r.sample_days_left;
  return r.deadline ? daysUntil(r.deadline, today) : null;
}

function toListing(r: ListingRow, today: string): Listing {
  const left = daysLeft(r, today);
  const open = r.status === "open" && (left === null || left >= 0);
  return {
    id: r.id,
    open,
    isSample: r.is_sample,
    category: r.category,
    title: r.title,
    summary: r.summary,
    client: r.client_label,
    clientKind: r.client_kind,
    amount: money(r.amount_manwon),
    period: days(r.period_days),
    start: r.start_date ?? "협의",
    registered: monthDay(r.created_at),
    deadline: !open ? "모집 마감" : left === null ? "모집 중" : left === 0 ? "오늘 마감" : `마감 ${left}일 전`,
    applicants: r.applicant_count,
    tags: r.tags ?? [],
    tasks: [...(r.project_tasks ?? [])].sort((a, b) => a.no - b.no).map(({ no, name, how }) => ({ no, name, how })),
    stages: [...(r.project_stages ?? [])].sort((a, b) => a.no - b.no),
  };
}

/** 공고 목록. 모집 중인 것, 실제 공고, 새로 등록한 것 순서. 읽지 못하면 null */
export async function getListings(): Promise<Listing[] | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("projects");

  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("projects")
    .select(LISTING_SELECT)
    .neq("status", "pending_client")
    .order("created_at", { ascending: false });
  if (error || !data) {
    console.error("공고 목록 읽기 실패", error?.message);
    return null;
  }
  const today = todayKst();
  const rank = (l: Listing) => (l.open ? 0 : 2) + (l.isSample ? 1 : 0);
  return (data as unknown as ListingRow[]).map((r) => toListing(r, today)).sort((a, b) => rank(a) - rank(b));
}

/** 공고 한 건. 없거나 아직 공개 전이면 null */
export async function getListing(id: string): Promise<Listing | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("projects");

  if (!isUuid(id)) return null;
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("projects")
    .select(LISTING_SELECT)
    .eq("id", id)
    .neq("status", "pending_client")
    .maybeSingle();
  if (error) console.error("공고 읽기 실패", error.message);
  return data ? toListing(data as unknown as ListingRow, todayKst()) : null;
}

/* ---------- 로그인한 사람이 보는 프로젝트 ---------- */

export type WorkTask = {
  id: string;
  no: number;
  name: string;
  how: string;
  /** 계약 전에는 null */
  state: TaskState | null;
  result: CheckResult | null;
  /** 매니저가 의뢰자에게 전하는 말 */
  note: string;
  /** 이 항목이 들어 있는 지급 단계 */
  stageNo: number;
  /** 매니저가 점검하며 남긴 화면. 저장소 안의 자리 */
  files: { id: string; path: string }[];
};

export type Answer = { no: number; answer: "ok" | "change"; memo: string };

export type ApplicationStatus = "submitted" | "recommended" | "not_recommended" | "selected" | "not_selected";

export type Application = {
  id: string;
  createdAt: string;
  partnerId: string;
  partnerLabel: string;
  partnerKind: string;
  amount: number;
  period: number;
  experience: string;
  answers: Answer[];
  status: ApplicationStatus;
  /** 지원할 때의 소개와 기술 */
  partnerIntro: string;
  partnerSkills: string[];
  /** 매니저에게만 보인다 */
  partnerEmail: string | null;
};

export type Contract = {
  id: string;
  signedAt: string;
  applicationId: string;
  clientId: string;
  partnerId: string;
  partnerLabel: string;
  amount: number;
  period: number;
  checkDays: number;
  /** 납기. 연장되면 뒤로 간다 */
  dueDate: string | null;
  /** 수수료(수행자 부담)와 부가세(의뢰자 부담) 비율 */
  feePercent: number;
  vatPercent: number;
};

export type Extension = {
  id: string;
  createdAt: string;
  days: number;
  reason: string;
  kind: "late_check" | "manual";
};

export type Handover = {
  items: { name: string; how: string }[];
  note: string;
  sentAt: string;
  receivedAt: string | null;
};

export type Payment = {
  id: string;
  stageNo: number;
  label: string;
  amount: number;
  status: "waiting" | "requested" | "approved";
  requestedAt: string | null;
  dueDate: string | null;
  decidedAt: string | null;
  revisionCount: number;
};

export type Work = {
  id: string;
  createdAt: string;
  status: ProjectStatus;
  /** 예시 공고. 지원을 받지 않는다 */
  isSample: boolean;
  category: string;
  title: string;
  summary: string;
  tags: string[];
  amount: number;
  period: number;
  startDate: string | null;
  deadline: string | null;
  applicantCount: number;
  clientId: string | null;
  clientLabel: string;
  clientKind: string;
  /** 매니저와 의뢰자 본인에게만 보인다 */
  clientEmail: string | null;
  tasks: WorkTask[];
  stages: Stage[];
  contract: Contract | null;
  /** 지금 다루는 지급: 의뢰자 확인을 기다리는 것, 없으면 다음에 보고할 것, 다 끝났으면 마지막 것 */
  payment: Payment | null;
  /** 단계마다 한 줄 */
  payments: Payment[];
  extensions: Extension[];
  handover: Handover | null;
  applications: Application[];
};

const WORK_SELECT = `
  id, created_at, status, is_sample, category, title, summary, tags, amount_manwon, period_days,
  start_date, deadline, applicant_count, client_id, client_label, client_kind,
  client:profiles!projects_client_id_fkey(email),
  project_tasks!project_tasks_project_id_fkey(id, no, name, how, stage_no),
  project_stages!project_stages_project_id_fkey(no, name, percent),
  task_checks!task_checks_project_id_fkey(task_id, state, result, note),
  check_files!check_files_project_id_fkey(id, task_id, path, created_at),
  contracts!contracts_project_id_fkey(id, signed_at, application_id, client_id, partner_id, partner_label, amount_manwon, period_days, check_days, due_date, fee_percent, vat_percent),
  payments!payments_project_id_fkey(id, stage_no, label, amount_manwon, status, requested_at, due_date, decided_at, revision_count),
  deadline_extensions!deadline_extensions_project_id_fkey(id, created_at, days, reason, kind),
  handovers!handovers_project_id_fkey(items, note, sent_at, received_at),
  applications!applications_project_id_fkey(id, created_at, partner_id, partner_label, partner_kind, amount_manwon, period_days, experience, answers, status, partner_intro, partner_skills, partner:profiles!applications_partner_id_fkey(email))
`;

/* eslint-disable @typescript-eslint/no-explicit-any -- DB에서 온 줄은 여기서 한 번만 모양을 맞춘다 */

/** 하나만 오는 줄이 배열로 올 때도 있어 맞춰 준다 */
function one<T>(v: T | T[] | null | undefined): T | null {
  return Array.isArray(v) ? (v[0] ?? null) : (v ?? null);
}

function many<T>(v: T | T[] | null | undefined): T[] {
  return Array.isArray(v) ? v : v ? [v] : [];
}

function toWork(r: any): Work {
  const checks = new Map<string, any>(many<any>(r.task_checks).map((c) => [c.task_id, c]));
  const contract = one<any>(r.contracts);
  const handover = one<any>(r.handovers);
  const files = many<any>(r.check_files).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
  const payments: Payment[] = many<any>(r.payments)
    .sort((a, b) => a.stage_no - b.stage_no)
    .map((p) => ({
      id: p.id,
      stageNo: p.stage_no,
      label: p.label,
      amount: p.amount_manwon,
      status: p.status,
      requestedAt: p.requested_at,
      dueDate: p.due_date,
      decidedAt: p.decided_at,
      revisionCount: p.revision_count,
    }));
  const payment =
    payments.find((p) => p.status === "requested") ??
    payments.find((p) => p.status === "waiting") ??
    payments[payments.length - 1] ??
    null;
  return {
    id: r.id,
    createdAt: r.created_at,
    status: r.status,
    isSample: r.is_sample,
    category: r.category,
    title: r.title,
    summary: r.summary,
    tags: r.tags ?? [],
    amount: r.amount_manwon,
    period: r.period_days,
    startDate: r.start_date,
    deadline: r.deadline,
    applicantCount: r.applicant_count,
    clientId: r.client_id,
    clientLabel: r.client_label,
    clientKind: r.client_kind,
    clientEmail: one<any>(r.client)?.email ?? null,
    tasks: many<any>(r.project_tasks)
      .sort((a, b) => a.no - b.no)
      .map((t) => {
        const c = checks.get(t.id);
        return {
          id: t.id,
          no: t.no,
          name: t.name,
          how: t.how,
          state: c?.state ?? null,
          result: c?.result ?? null,
          note: c?.note ?? "",
          stageNo: t.stage_no ?? 1,
          files: files.filter((f) => f.task_id === t.id).map((f) => ({ id: f.id, path: f.path })),
        };
      }),
    stages: many<Stage>(r.project_stages).sort((a, b) => a.no - b.no),
    contract: contract
      ? {
          id: contract.id,
          signedAt: contract.signed_at,
          applicationId: contract.application_id,
          clientId: contract.client_id,
          partnerId: contract.partner_id,
          partnerLabel: contract.partner_label,
          amount: contract.amount_manwon,
          period: contract.period_days,
          checkDays: contract.check_days,
          dueDate: contract.due_date,
          feePercent: contract.fee_percent,
          vatPercent: contract.vat_percent,
        }
      : null,
    payment,
    payments,
    extensions: many<any>(r.deadline_extensions)
      .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
      .map((x) => ({ id: x.id, createdAt: x.created_at, days: x.days, reason: x.reason, kind: x.kind })),
    handover: handover
      ? {
          items: Array.isArray(handover.items) ? handover.items : [],
          note: handover.note ?? "",
          sentAt: handover.sent_at,
          receivedAt: handover.received_at,
        }
      : null,
    applications: many<any>(r.applications)
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((a) => ({
        id: a.id,
        createdAt: a.created_at,
        partnerId: a.partner_id,
        partnerLabel: a.partner_label,
        partnerKind: a.partner_kind,
        amount: a.amount_manwon,
        period: a.period_days,
        experience: a.experience,
        answers: Array.isArray(a.answers) ? a.answers : [],
        status: a.status,
        partnerIntro: a.partner_intro ?? "",
        partnerSkills: a.partner_skills ?? [],
        partnerEmail: one<any>(a.partner)?.email ?? null,
      })),
  };
}

/* eslint-enable @typescript-eslint/no-explicit-any */

/** 프로젝트 한 건과 딸린 것들. 볼 수 없거나 없으면 null */
export async function getWork(id: string | undefined): Promise<Work | null> {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase.from("projects").select(WORK_SELECT).eq("id", id).maybeSingle();
  if (error) console.error("프로젝트 읽기 실패", error.message);
  return data ? toWork(data) : null;
}

/** 의뢰자의 프로젝트. 읽지 못하면 null */
export async function getClientWorks(clientId: string): Promise<Work[] | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("projects")
    .select(WORK_SELECT)
    .eq("client_id", clientId)
    .eq("is_sample", false)
    .order("created_at", { ascending: false });
  if (error || !data) {
    console.error("의뢰자 프로젝트 읽기 실패", error?.message);
    return null;
  }
  return data.map(toWork);
}

/** 매니저가 보는 모든 프로젝트(예시 공고는 뺀다). 읽지 못하면 null */
export async function getStaffWorks(): Promise<Work[] | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("projects")
    .select(WORK_SELECT)
    .eq("is_sample", false)
    .order("created_at", { ascending: false });
  if (error || !data) {
    console.error("프로젝트 목록 읽기 실패", error?.message);
    return null;
  }
  return data.map(toWork);
}

/** 수행자가 지원했거나 계약한 프로젝트. 읽지 못하면 null */
export async function getPartnerWorks(partnerId: string): Promise<Work[] | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data: mine, error: mineError } = await supabase
    .from("applications")
    .select("project_id")
    .eq("partner_id", partnerId);
  if (mineError || !mine) {
    console.error("지원 목록 읽기 실패", mineError?.message);
    return null;
  }
  if (mine.length === 0) return [];
  const { data, error } = await supabase
    .from("projects")
    .select(WORK_SELECT)
    .in(
      "id",
      mine.map((m) => m.project_id),
    )
    .order("created_at", { ascending: false });
  if (error || !data) {
    console.error("수행자 프로젝트 읽기 실패", error?.message);
    return null;
  }
  return data.map(toWork);
}

export type Consultation = {
  id: string;
  createdAt: string;
  wish: string;
  name: string;
  phone: string;
  contactTime: string | null;
  isGovFunded: boolean;
  status: ConsultStatus;
  /** 매니저가 적은 메모 */
  memo: string;
  handledAt: string | null;
  /** 이 상담으로 등록한 프로젝트 */
  projectId: string | null;
  /** 로그인해서 신청했으면 그 계정의 이메일 */
  userEmail: string | null;
};

export { CONSULT_STATUS_NAME, type ConsultStatus };

const CONSULT_SELECT =
  "id, created_at, wish, name, phone, contact_time, is_gov_funded, status, memo, handled_at, project_id, applicant:profiles!consultations_user_id_fkey(email)";

/* eslint-disable-next-line @typescript-eslint/no-explicit-any -- DB에서 온 줄 */
function toConsultation(c: any): Consultation {
  const applicant = Array.isArray(c.applicant) ? c.applicant[0] : c.applicant;
  return {
    id: c.id,
    createdAt: c.created_at,
    wish: c.wish,
    name: c.name,
    phone: c.phone,
    contactTime: c.contact_time,
    isGovFunded: c.is_gov_funded,
    status: c.status,
    memo: c.memo ?? "",
    handledAt: c.handled_at,
    projectId: c.project_id,
    userEmail: applicant?.email ?? null,
  };
}

/** 상담 신청 한 건. 매니저만 읽을 수 있다 */
export async function getConsultation(id: string | undefined): Promise<Consultation | null> {
  if (!isUuid(id)) return null;
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase.from("consultations").select(CONSULT_SELECT).eq("id", id).maybeSingle();
  if (error) console.error("상담 신청 읽기 실패", error.message);
  return data ? toConsultation(data) : null;
}

/** 최근 상담 신청. 매니저만 읽을 수 있다 */
export async function getRecentConsultations(limit = 5): Promise<Consultation[] | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("consultations")
    .select(CONSULT_SELECT)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error || !data) {
    console.error("상담 신청 읽기 실패", error?.message);
    return null;
  }
  return data.map(toConsultation);
}

/* ---------- 기록, 알림, 내 정보, 점검 화면 ---------- */

export type ProjectEvent = { id: number; createdAt: string; kind: string; detail: string };

/** 프로젝트에서 있었던 일. 새것이 위 */
export async function getEvents(projectId: string): Promise<ProjectEvent[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("project_events")
    .select("id, created_at, kind, detail")
    .eq("project_id", projectId)
    .order("id", { ascending: false })
    .limit(100);
  if (error || !data) {
    console.error("기록 읽기 실패", error?.message);
    return [];
  }
  return data.map((e) => ({ id: e.id, createdAt: e.created_at, kind: e.kind, detail: e.detail }));
}

export type Notice = { id: number; createdAt: string; title: string; link: string; read: boolean };

/** 내 알림. 새것이 위. 읽지 못하면 null */
export async function getNotices(limit = 50): Promise<Notice[] | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("notifications")
    .select("id, created_at, title, link, read_at")
    .order("id", { ascending: false })
    .limit(limit);
  if (error || !data) {
    console.error("알림 읽기 실패", error?.message);
    return null;
  }
  return data.map((n) => ({
    id: n.id,
    createdAt: n.created_at,
    title: n.title,
    link: n.link,
    read: n.read_at !== null,
  }));
}

/** 아직 읽지 않은 알림 수 */
export async function getUnreadCount(): Promise<number> {
  const supabase = await createClient();
  if (!supabase) return 0;
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  if (error) console.error("알림 수 읽기 실패", error.message);
  return count ?? 0;
}

export type MyProfile = {
  email: string;
  name: string;
  phone: string;
  org: string;
  kind: string;
  intro: string;
  skills: string[];
  links: string[];
};

/** 로그인한 사람의 회원 정보 */
export async function getMyProfile(userId: string): Promise<MyProfile | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("profiles")
    .select("email, name, phone, org, kind, intro, skills, links")
    .eq("id", userId)
    .maybeSingle();
  if (error || !data) {
    console.error("회원 정보 읽기 실패", error?.message);
    return null;
  }
  return {
    email: data.email,
    name: data.name ?? "",
    phone: data.phone ?? "",
    org: data.org ?? "",
    kind: data.kind ?? "",
    intro: data.intro ?? "",
    skills: data.skills ?? [],
    links: data.links ?? [],
  };
}

/** 점검 화면 파일을 잠깐 볼 수 있는 주소로 바꾼다. 볼 수 없는 파일은 빠진다 */
export async function signShots(paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const supabase = await createClient();
  if (!supabase) return {};
  const { data, error } = await supabase.storage.from("check-shots").createSignedUrls(paths, 60 * 60);
  if (error || !data) {
    console.error("점검 화면 주소 만들기 실패", error?.message);
    return {};
  }
  const out: Record<string, string> = {};
  for (const d of data) {
    if (d.path && d.signedUrl) out[d.path] = d.signedUrl;
  }
  return out;
}

/* ---------- 지급 단계 ---------- */

/** 지금 점검하고 보고할 단계의 번호. 모든 단계의 지급이 승인됐으면 null */
export function openStageNo(w: Pick<Work, "payments">): number | null {
  return (
    w.payments.find((p) => p.status === "requested")?.stageNo ??
    w.payments.find((p) => p.status === "waiting")?.stageNo ??
    null
  );
}

/** 단계를 한 줄로. "계약금 30% → 중도금 30% → 잔금 40%" */
export function stageLine(stages: Stage[]) {
  return stages.map((s) => `${s.name} ${s.percent}%`).join(" → ");
}

/* ---------- 상태를 쉬운 말로 ---------- */

export const STATUS_NAME: Record<ProjectStatus, string> = {
  pending_client: "의뢰자 확인 기다리는 중",
  open: "모집 중",
  closed: "모집 마감",
  recommended: "추천 보냄",
  in_progress: "진행 중",
  reported: "완료 보고 보냄",
  done: "지급 승인 끝남",
};

/** 지원서의 답을 한 줄로 */
export function answerSummary(answers: Answer[]) {
  const changes = answers.filter((a) => a.answer === "change");
  if (changes.length === 0) {
    return { allOk: true, text: `${answers.length}개 항목 모두 확인 방법대로 보여 줄 수 있다고 답함` };
  }
  return {
    allOk: false,
    text: `${changes.map((a) => `${a.no}번`).join(", ")} 항목은 확인 방법을 바꾸자고 제안함`,
  };
}
