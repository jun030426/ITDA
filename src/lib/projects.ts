import { cacheLife, cacheTag } from "next/cache";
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
};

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
};

const LISTING_SELECT =
  "id, created_at, status, is_sample, category, title, summary, tags, amount_manwon, period_days, start_date, deadline, sample_days_left, applicant_count, client_label, client_kind, project_tasks!project_tasks_project_id_fkey(no, name, how)";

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
  contract: Contract | null;
  payment: Payment | null;
  applications: Application[];
};

const WORK_SELECT = `
  id, created_at, status, is_sample, category, title, summary, tags, amount_manwon, period_days,
  start_date, deadline, applicant_count, client_id, client_label, client_kind,
  client:profiles!projects_client_id_fkey(email),
  project_tasks!project_tasks_project_id_fkey(id, no, name, how),
  task_checks!task_checks_project_id_fkey(task_id, state, result, note),
  contracts!contracts_project_id_fkey(id, signed_at, application_id, client_id, partner_id, partner_label, amount_manwon, period_days, check_days),
  payments!payments_project_id_fkey(id, stage_no, label, amount_manwon, status, requested_at, due_date, decided_at, revision_count),
  applications!applications_project_id_fkey(id, created_at, partner_id, partner_label, partner_kind, amount_manwon, period_days, experience, answers, status, partner:profiles!applications_partner_id_fkey(email))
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
  const payment = many<any>(r.payments).sort((a, b) => a.stage_no - b.stage_no)[0] ?? null;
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
        };
      }),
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
        }
      : null,
    payment: payment
      ? {
          id: payment.id,
          stageNo: payment.stage_no,
          label: payment.label,
          amount: payment.amount_manwon,
          status: payment.status,
          requestedAt: payment.requested_at,
          dueDate: payment.due_date,
          decidedAt: payment.decided_at,
          revisionCount: payment.revision_count,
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
};

/** 최근 상담 신청. 매니저만 읽을 수 있다 */
export async function getRecentConsultations(limit = 5): Promise<Consultation[] | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("consultations")
    .select("id, created_at, wish, name, phone, contact_time, is_gov_funded")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error || !data) {
    console.error("상담 신청 읽기 실패", error?.message);
    return null;
  }
  return data.map((c) => ({
    id: c.id,
    createdAt: c.created_at,
    wish: c.wish,
    name: c.name,
    phone: c.phone,
    contactTime: c.contact_time,
    isGovFunded: c.is_gov_funded,
  }));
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
