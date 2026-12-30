"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer } from "./auth";
import { isUuid, todayKst } from "./format";
import { CATEGORIES } from "./projects";
import type { MemberRole } from "./roles";
import { createClient } from "./supabase/server";

/**
 * 프로젝트의 상태를 바꾸는 일들.
 * 여기서는 적은 값을 살피고 DB 함수를 부른다. 누가 무엇을 할 수 있는지는 DB 함수가 한 번 더 확인한다.
 */

export type ActionState = {
  status: "idle" | "error" | "done";
  message: string;
  /** 새로 만든 것의 아이디 */
  id?: string;
};

const NOT_CONNECTED = "아직 저장소가 연결되지 않았습니다. 잠시 뒤에 다시 해 주세요.";
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function fail(message: string): ActionState {
  return { status: "error", message };
}

function text(formData: FormData, key: string, max: number) {
  const v = formData.get(key);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/** "1,450" 같은 값에서 숫자만 읽는다. 숫자가 없으면 NaN */
function number(formData: FormData, key: string) {
  const digits = text(formData, key, 20).replace(/[^\d]/g, "");
  return digits ? Number(digits) : Number.NaN;
}

/** 로그인과 권한을 확인하고 DB 연결을 돌려준다 */
async function ready(roles: MemberRole[], who: string) {
  const viewer = await getViewer();
  if (!viewer) return { error: fail("로그인이 풀렸습니다. 다시 로그인해 주세요.") } as const;
  if (!roles.includes(viewer.role)) return { error: fail(`${who}만 할 수 있는 일입니다.`) } as const;
  const supabase = await createClient();
  if (!supabase) return { error: fail(NOT_CONNECTED) } as const;
  return { supabase, viewer } as const;
}

/** DB 함수가 돌려준 까닭을 쉬운 말로 바꾼다 */
function explain(message: string, fallback: string) {
  const known: [string, string][] = [
    ["client_not_found", "1단계: 이 이메일로 가입한 의뢰자 계정이 없습니다. 의뢰자가 먼저 회원가입해야 합니다."],
    ["tasks_required", "과업 항목을 하나 이상 적어 주세요."],
    ["not_open", "지금은 지원을 받지 않는 프로젝트입니다."],
    ["already_applied", "이미 지원한 프로젝트입니다."],
    ["answers_required", "과업 항목마다 답을 골라 주세요."],
    ["memo_required", "바꾸고 싶다고 고른 항목에는 어떻게 바꾸고 싶은지 적어 주세요."],
    ["pick_1_to_4", "추천할 곳을 1곳에서 4곳까지 골라 주세요."],
    ["bad_applications", "고른 지원서를 다시 확인해 주세요. 화면을 새로 고친 뒤 다시 해 주세요."],
    ["note_required", "확인 필요로 적을 때는 의뢰자에게 전할 말을 적어 주세요."],
    ["checks_not_done", "아직 점검이 끝나지 않은 항목이 있습니다."],
    ["nothing_to_revise", "확인이 필요한 항목이 없어 수정 요청을 보낼 수 없습니다."],
    ["stage_without_task", "3단계: 과업 항목이 하나도 없는 지급 단계가 있습니다. 단계마다 항목을 하나 이상 넣어 주세요."],
    ["bad_stages", "3단계: 지급 단계를 다시 확인해 주세요. 단계마다 이름과 비율을 적고, 비율의 합이 100이어야 합니다."],
    ["bad_days", "늘릴 날수를 1일에서 365일 사이로 적어 주세요."],
    ["reason_required", "납기를 늘리는 까닭을 적어 주세요."],
    ["items_required", "넘긴 것을 하나 이상 적어 주세요."],
    ["too_many_files", "항목 하나에 화면은 5장까지 올릴 수 있습니다."],
    ["bad_path", "화면을 올리지 못했습니다. 다시 해 주세요."],
    ["bad_kind", "구분을 다시 골라 주세요."],
    ["bad_status", "상태를 다시 골라 주세요."],
    ["staff_only", "매니저만 할 수 있는 일입니다."],
    ["partner_only", "수행자만 할 수 있는 일입니다."],
    ["not_allowed", "지금은 할 수 없는 일입니다. 화면을 새로 고친 뒤 다시 확인해 주세요."],
  ];
  return known.find(([code]) => message.includes(code))?.[1] ?? fallback;
}

/** 매니저가 상담한 내용으로 프로젝트를 등록한다 */
export async function registerProject(formData: FormData): Promise<ActionState> {
  const clientEmail = text(formData, "clientEmail", 254).toLowerCase();
  const clientKind = text(formData, "clientKind", 20);
  const consultDate = text(formData, "consultDate", 10);
  const title = text(formData, "title", 80);
  const summary = text(formData, "summary", 1000);
  const category = text(formData, "category", 20);
  const tags = text(formData, "tags", 200)
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 5);
  const amount = number(formData, "amount");
  const period = number(formData, "period");
  const start = text(formData, "start", 10);
  const deadline = text(formData, "deadline", 10);

  const consultationId = text(formData, "consultationId", 36);

  let tasks: { name: string; how: string; stage: number }[] = [];
  try {
    const parsed: unknown = JSON.parse(text(formData, "tasks", 20000) || "[]");
    if (Array.isArray(parsed)) {
      tasks = parsed
        .map((t) => ({
          name: typeof t?.name === "string" ? t.name.trim().slice(0, 80) : "",
          how: typeof t?.how === "string" ? t.how.trim().slice(0, 300) : "",
          stage: Number.isInteger(t?.stage) ? (t.stage as number) : 1,
        }))
        .filter((t) => t.name || t.how);
    }
  } catch {
    tasks = [];
  }

  // 지급 단계. 적지 않으면 한 번에 지급한다
  let stages: { name: string; percent: number }[] = [];
  try {
    const parsed: unknown = JSON.parse(text(formData, "stages", 4000) || "[]");
    if (Array.isArray(parsed)) {
      stages = parsed.map((x) => ({
        name: typeof x?.name === "string" ? x.name.trim().slice(0, 30) : "",
        percent: Number(String(x?.percent ?? "").replace(/[^\d]/g, "") || Number.NaN),
      }));
    }
  } catch {
    stages = [];
  }
  if (stages.length === 0) stages = [{ name: "지급", percent: 100 }];

  if (!EMAIL_RE.test(clientEmail)) return fail("1단계: 의뢰자가 가입한 이메일을 적어 주세요.");
  if (!title) return fail("1단계: 프로젝트 이름을 적어 주세요.");
  if (!summary) return fail("1단계: 프로젝트 설명을 적어 주세요.");
  if (!(CATEGORIES as readonly string[]).includes(category)) return fail("1단계: 분야를 골라 주세요.");
  if (consultDate && !DATE_RE.test(consultDate)) return fail("1단계: 상담한 날을 다시 확인해 주세요.");
  if (!Number.isInteger(amount) || amount < 1 || amount > 1_000_000) {
    return fail("2단계: 예상 금액을 만 원 단위 숫자로 적어 주세요. 예: 1450");
  }
  if (!Number.isInteger(period) || period < 1 || period > 1000) {
    return fail("2단계: 예상 기간을 날수로 적어 주세요. 예: 60");
  }
  if (start && !DATE_RE.test(start)) return fail("2단계: 예상 시작일을 다시 확인해 주세요.");
  if (!DATE_RE.test(deadline)) return fail("2단계: 지원 마감일을 골라 주세요.");
  if (deadline < todayKst()) return fail("2단계: 지원 마감일이 오늘보다 앞입니다.");
  if (tasks.length === 0) return fail("3단계: 과업 항목을 하나 이상 적어 주세요.");
  if (tasks.length > 30) return fail("3단계: 과업 항목은 30개까지 적을 수 있습니다.");
  const blank = tasks.findIndex((t) => !t.name || !t.how);
  if (blank >= 0) return fail(`3단계: ${blank + 1}번 항목의 이름과 확인 방법을 모두 적어 주세요.`);
  if (stages.length > 10) return fail("3단계: 지급 단계는 10개까지 나눌 수 있습니다.");
  const badStage = stages.findIndex((x) => !x.name || !Number.isInteger(x.percent) || x.percent < 1 || x.percent > 100);
  if (badStage >= 0) return fail(`3단계: ${badStage + 1}번째 지급 단계의 이름과 비율(1~100)을 적어 주세요.`);
  const sum = stages.reduce((a, x) => a + x.percent, 0);
  if (sum !== 100) return fail(`3단계: 지급 단계 비율의 합이 100이어야 합니다. 지금은 ${sum}입니다.`);
  if (tasks.some((t) => t.stage < 1 || t.stage > stages.length)) {
    return fail("3단계: 과업 항목마다 지급 단계를 골라 주세요.");
  }
  const empty = stages.findIndex((_, i) => !tasks.some((t) => t.stage === i + 1));
  if (empty >= 0) return fail(`3단계: ${empty + 1}번째 지급 단계(${stages[empty].name})에 과업 항목을 하나 이상 넣어 주세요.`);

  const r = await ready(["manager", "owner"], "매니저");
  if (r.error) return r.error;

  const { data, error } = await r.supabase.rpc("register_project", {
    p: {
      client_email: clientEmail,
      client_kind: clientKind,
      consult_date: consultDate,
      title,
      summary,
      category,
      tags,
      amount_manwon: amount,
      period_days: period,
      start_date: start,
      deadline,
      is_gov_funded: formData.get("isGovFunded") === "on",
      tasks,
      stages,
      consultation_id: isUuid(consultationId) ? consultationId : "",
    },
  });
  if (error) {
    console.error("프로젝트 등록 실패", error.code, error.message);
    return fail(explain(error.message, "프로젝트를 등록하지 못했습니다. 적은 내용을 다시 확인해 주세요."));
  }

  refresh();
  return {
    status: "done",
    message: "프로젝트를 등록했습니다. 의뢰자가 내 프로젝트 화면에서 확인하면 공개됩니다.",
    id: typeof data === "string" ? data : undefined,
  };
}

/** 의뢰자가 매니저가 등록한 내용을 확인한다. 확인하면 프로젝트 찾기에 공개된다 */
export async function confirmProject(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const project = text(formData, "p", 36);
  if (!isUuid(project)) return fail("프로젝트를 찾지 못했습니다.");
  const r = await ready(["client"], "의뢰자");
  if (r.error) return r.error;

  const { error } = await r.supabase.rpc("confirm_project", { p_project: project });
  if (error) {
    console.error("프로젝트 확인 실패", error.code, error.message);
    return fail(explain(error.message, "확인하지 못했습니다. 잠시 뒤에 다시 해 주세요."));
  }
  updateTag("projects");
  redirect("/client/projects");
}

/** 수행자가 지원서를 보낸다 */
export async function applyToProject(formData: FormData): Promise<ActionState> {
  const project = text(formData, "p", 36);
  const amount = number(formData, "amount");
  const period = number(formData, "period");
  const kind = text(formData, "kind", 10);
  const experience = text(formData, "experience", 1000);
  const nos = text(formData, "taskNos", 200)
    .split(",")
    .map((n) => Number(n))
    .filter((n) => Number.isInteger(n) && n > 0);

  if (!isUuid(project)) return fail("프로젝트를 찾지 못했습니다.");
  if (!Number.isInteger(amount) || amount < 1 || amount > 1_000_000) {
    return fail("견적 금액을 만 원 단위 숫자로 적어 주세요. 예: 1450");
  }
  if (!Number.isInteger(period) || period < 1 || period > 1000) {
    return fail("예상 기간을 날수로 적어 주세요. 예: 60");
  }
  if (kind !== "개인" && kind !== "법인") return fail("개인과 법인 가운데 하나를 골라 주세요.");

  const answers = nos.map((no) => {
    const answer = formData.get(`answer-${no}`) === "change" ? "change" : "ok";
    return { no, answer, memo: answer === "change" ? text(formData, `memo-${no}`, 300) : "" };
  });
  const noMemo = answers.find((a) => a.answer === "change" && !a.memo);
  if (noMemo) return fail(`${noMemo.no}번 항목: 확인 방법을 어떻게 바꾸고 싶은지 적어 주세요.`);

  const r = await ready(["partner"], "수행자");
  if (r.error) return r.error;

  const { error } = await r.supabase.rpc("apply_to_project", {
    p_project: project,
    p_amount: amount,
    p_period: period,
    p_kind: kind,
    p_experience: experience,
    p_answers: answers,
  });
  if (error) {
    console.error("지원 실패", error.code, error.message);
    return fail(explain(error.message, "지원서를 보내지 못했습니다. 잠시 뒤에 다시 해 주세요."));
  }
  updateTag("projects");
  redirect("/partner/progress?sent=1");
}

/** 매니저가 지원자 가운데 의뢰자에게 추천할 곳을 고른다 */
export async function recommendApplicants(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const project = text(formData, "p", 36);
  const picked = formData.getAll("app").filter(isUuid);
  if (!isUuid(project)) return fail("프로젝트를 찾지 못했습니다.");
  if (picked.length < 1 || picked.length > 4) return fail("추천할 곳을 1곳에서 4곳까지 골라 주세요.");

  const r = await ready(["manager", "owner"], "매니저");
  if (r.error) return r.error;

  const { error } = await r.supabase.rpc("recommend_applicants", {
    p_project: project,
    p_applications: picked,
  });
  if (error) {
    console.error("추천 실패", error.code, error.message);
    return fail(explain(error.message, "추천을 보내지 못했습니다. 잠시 뒤에 다시 해 주세요."));
  }
  updateTag("projects");
  redirect("/manager/projects");
}

/** 의뢰자가 추천받은 곳 가운데 한 곳과 계약한다 */
export async function signContract(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const application = text(formData, "a", 36);
  if (!isUuid(application)) return fail("계약할 지원자를 찾지 못했습니다.");
  const r = await ready(["client"], "의뢰자");
  if (r.error) return r.error;

  const { data, error } = await r.supabase.rpc("sign_contract", { p_application: application });
  if (error || !isUuid(data)) {
    console.error("계약 실패", error?.code, error?.message);
    return fail(explain(error?.message ?? "", "계약하지 못했습니다. 잠시 뒤에 다시 해 주세요."));
  }
  updateTag("projects");
  redirect(`/client/progress?p=${data}`);
}

/** 수행자가 끝낸 항목의 확인을 매니저에게 요청한다 */
export async function requestCheck(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const task = text(formData, "task", 36);
  if (!isUuid(task)) return fail("항목을 찾지 못했습니다.");
  const r = await ready(["partner"], "수행자");
  if (r.error) return r.error;

  const { error } = await r.supabase.rpc("request_check", { p_task: task });
  if (error) {
    console.error("확인 요청 실패", error.code, error.message);
    return fail(explain(error.message, "확인 요청을 보내지 못했습니다. 잠시 뒤에 다시 해 주세요."));
  }
  refresh();
  return { status: "done", message: "확인 요청을 보냈습니다." };
}

/** 매니저가 항목을 점검한 결과를 저장한다 */
export async function saveCheck(formData: FormData): Promise<ActionState> {
  const task = text(formData, "task", 36);
  const result = text(formData, "result", 10);
  const note = text(formData, "note", 500);
  if (!isUuid(task)) return fail("항목을 찾지 못했습니다.");
  if (result !== "pass" && result !== "check") return fail("점검 결과를 골라 주세요.");
  if (result === "check" && !note) return fail("확인 필요로 적을 때는 의뢰자에게 전할 말을 적어 주세요.");

  const r = await ready(["manager", "owner"], "매니저");
  if (r.error) return r.error;

  const { error } = await r.supabase.rpc("save_check", { p_task: task, p_result: result, p_note: note });
  if (error) {
    console.error("점검 저장 실패", error.code, error.message);
    return fail(explain(error.message, "점검 결과를 저장하지 못했습니다. 잠시 뒤에 다시 해 주세요."));
  }
  refresh();
  return { status: "done", message: "점검 결과를 저장했습니다." };
}

/** 모든 항목의 점검이 끝나면 매니저가 의뢰자에게 완료 보고를 보낸다 */
export async function sendReport(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const project = text(formData, "p", 36);
  if (!isUuid(project)) return fail("프로젝트를 찾지 못했습니다.");
  const r = await ready(["manager", "owner"], "매니저");
  if (r.error) return r.error;

  const { error } = await r.supabase.rpc("send_report", { p_project: project });
  if (error) {
    console.error("완료 보고 실패", error.code, error.message);
    return fail(explain(error.message, "완료 보고를 보내지 못했습니다. 잠시 뒤에 다시 해 주세요."));
  }
  refresh();
  return { status: "done", message: "의뢰자에게 완료 보고를 보냈습니다." };
}

/** 의뢰자가 지급을 승인하거나 수정을 요청한다. 승인은 기록만 남는다(실제 돈은 오가지 않는다) */
export async function decidePayment(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const project = text(formData, "p", 36);
  const decision = text(formData, "decision", 10);
  if (!isUuid(project)) return fail("프로젝트를 찾지 못했습니다.");
  if (decision !== "approve" && decision !== "revise") return fail("지급 승인과 수정 요청 가운데 하나를 골라 주세요.");

  const r = await ready(["client"], "의뢰자");
  if (r.error) return r.error;

  const { error } = await r.supabase.rpc("decide_payment", { p_project: project, p_decision: decision });
  if (error) {
    console.error("지급 결정 실패", error.code, error.message);
    return fail(explain(error.message, "결정을 저장하지 못했습니다. 잠시 뒤에 다시 해 주세요."));
  }
  // 수정을 요청하면 다시 진행 중이 되므로 진행 화면으로 보낸다
  if (decision === "revise") redirect(`/client/progress?p=${project}`);
  refresh();
  return { status: "done", message: "지급을 승인했습니다." };
}

/* ---------- 납기, 인도, 점검 화면 ---------- */

/** 매니저가 의뢰자 쪽 사정으로 늦어진 날수만큼 납기를 늘린다 */
export async function extendDeadline(formData: FormData): Promise<ActionState> {
  const project = text(formData, "p", 36);
  const daysToAdd = number(formData, "days");
  const reason = text(formData, "reason", 300);
  if (!isUuid(project)) return fail("프로젝트를 찾지 못했습니다.");
  if (!Number.isInteger(daysToAdd) || daysToAdd < 1 || daysToAdd > 365) {
    return fail("늘릴 날수를 1일에서 365일 사이로 적어 주세요.");
  }
  if (!reason) return fail("납기를 늘리는 까닭을 적어 주세요.");

  const r = await ready(["manager", "owner"], "매니저");
  if (r.error) return r.error;

  const { error } = await r.supabase.rpc("extend_deadline", { p_project: project, p_days: daysToAdd, p_reason: reason });
  if (error) {
    console.error("납기 연장 실패", error.code, error.message);
    return fail(explain(error.message, "납기를 늘리지 못했습니다. 잠시 뒤에 다시 해 주세요."));
  }
  refresh();
  return { status: "done", message: `납기를 ${daysToAdd}일 늘렸습니다.` };
}

/** 수행자가 마지막 지급 승인 뒤에 넘긴 것을 적는다. 비밀번호는 받지 않는다 */
export async function sendHandover(formData: FormData): Promise<ActionState> {
  const project = text(formData, "p", 36);
  const note = text(formData, "note", 500);
  if (!isUuid(project)) return fail("프로젝트를 찾지 못했습니다.");
  const items: { name: string; how: string }[] = [];
  for (let i = 0; i < 6; i += 1) {
    const name = text(formData, `item-name-${i}`, 80);
    const how = text(formData, `item-how-${i}`, 300);
    if (name && how) items.push({ name, how });
    else if (name) return fail(`${name}: 어떻게 넘겼는지 적어 주세요. 넘기지 않았다면 이름을 지워 주세요.`);
  }
  if (items.length === 0) return fail("넘긴 것과 어떻게 넘겼는지를 하나 이상 적어 주세요.");

  const r = await ready(["partner"], "수행자");
  if (r.error) return r.error;

  const { error } = await r.supabase.rpc("send_handover", { p_project: project, p_items: items, p_note: note });
  if (error) {
    console.error("인도 기록 실패", error.code, error.message);
    return fail(explain(error.message, "저장하지 못했습니다. 잠시 뒤에 다시 해 주세요."));
  }
  refresh();
  return { status: "done", message: "넘긴 내용을 저장했습니다. 의뢰자가 받았는지 확인합니다." };
}

/** 의뢰자가 소스코드와 계정을 받았다고 확인한다 */
export async function confirmHandover(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const project = text(formData, "p", 36);
  if (!isUuid(project)) return fail("프로젝트를 찾지 못했습니다.");
  const r = await ready(["client"], "의뢰자");
  if (r.error) return r.error;

  const { error } = await r.supabase.rpc("confirm_handover", { p_project: project });
  if (error) {
    console.error("인도 확인 실패", error.code, error.message);
    return fail(explain(error.message, "확인하지 못했습니다. 잠시 뒤에 다시 해 주세요."));
  }
  refresh();
  return { status: "done", message: "받았다고 확인했습니다." };
}

const SHOT_TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
const SHOT_MAX = 3 * 1024 * 1024;

/** 매니저가 항목을 점검하며 본 화면(캡처)을 올린다 */
export async function uploadCheckFile(formData: FormData): Promise<ActionState> {
  const task = text(formData, "task", 36);
  const file = formData.get("file");
  if (!isUuid(task)) return fail("항목을 찾지 못했습니다.");
  if (!(file instanceof File) || file.size === 0) return fail("올릴 그림 파일을 골라 주세요.");
  const ext = SHOT_TYPES[file.type];
  if (!ext) return fail("PNG, JPG, WEBP 그림만 올릴 수 있습니다.");
  if (file.size > SHOT_MAX) return fail("그림은 한 장에 3MB까지 올릴 수 있습니다.");

  const r = await ready(["manager", "owner"], "매니저");
  if (r.error) return r.error;

  const { data: check } = await r.supabase.from("task_checks").select("project_id").eq("task_id", task).maybeSingle();
  if (!check) return fail("항목을 찾지 못했습니다.");

  const path = `${check.project_id}/${task}/${crypto.randomUUID()}.${ext}`;
  const bucket = r.supabase.storage.from("check-shots");
  const { error: upError } = await bucket.upload(path, file, { contentType: file.type });
  if (upError) {
    console.error("점검 화면 올리기 실패", upError.message);
    return fail("그림을 올리지 못했습니다. 잠시 뒤에 다시 해 주세요.");
  }
  const { error } = await r.supabase.rpc("add_check_file", { p_task: task, p_path: path });
  if (error) {
    console.error("점검 화면 붙이기 실패", error.code, error.message);
    await bucket.remove([path]);
    return fail(explain(error.message, "그림을 붙이지 못했습니다. 잠시 뒤에 다시 해 주세요."));
  }
  refresh();
  return { status: "done", message: "화면을 올렸습니다." };
}

/** 올린 점검 화면을 지운다 */
export async function removeCheckFile(formData: FormData): Promise<ActionState> {
  const id = text(formData, "file", 36);
  if (!isUuid(id)) return fail("그림을 찾지 못했습니다.");
  const r = await ready(["manager", "owner"], "매니저");
  if (r.error) return r.error;

  const { data, error } = await r.supabase.rpc("remove_check_file", { p_id: id });
  if (error || typeof data !== "string") {
    console.error("점검 화면 지우기 실패", error?.code, error?.message);
    return fail(explain(error?.message ?? "", "그림을 지우지 못했습니다. 잠시 뒤에 다시 해 주세요."));
  }
  const { error: rmError } = await r.supabase.storage.from("check-shots").remove([data]);
  if (rmError) console.error("저장소에서 그림 지우기 실패", rmError.message);
  refresh();
  return { status: "done", message: "화면을 지웠습니다." };
}

/* ---------- 상담 신청, 내 정보, 알림 ---------- */

/** 매니저가 상담 신청의 상태와 메모를 적는다 */
export async function handleConsultation(formData: FormData): Promise<ActionState> {
  const id = text(formData, "id", 36);
  const status = text(formData, "status", 20);
  const memo = text(formData, "memo", 1000);
  if (!isUuid(id)) return fail("상담 신청을 찾지 못했습니다.");
  if (!["new", "contacted", "registered", "closed"].includes(status)) return fail("상태를 골라 주세요.");

  const r = await ready(["manager", "owner"], "매니저");
  if (r.error) return r.error;

  const { error } = await r.supabase.rpc("handle_consultation", { p_id: id, p_status: status, p_memo: memo });
  if (error) {
    console.error("상담 처리 저장 실패", error.code, error.message);
    return fail(explain(error.message, "저장하지 못했습니다. 잠시 뒤에 다시 해 주세요."));
  }
  refresh();
  return { status: "done", message: "저장했습니다." };
}

/** 내 정보를 고친다 */
export async function saveProfile(formData: FormData): Promise<ActionState> {
  const list = (key: string, max: number) =>
    text(formData, key, 2000)
      .split(/[,\n]/)
      .map((x) => x.trim())
      .filter(Boolean)
      .slice(0, max);
  const links = list("links", 5);
  const bad = links.find((l) => !/^https?:\/\//i.test(l));
  if (bad) return fail(`주소는 http:// 또는 https://로 시작해야 합니다: ${bad.slice(0, 60)}`);
  const kind = text(formData, "kind", 10);
  if (!["", "개인", "개인사업자", "법인"].includes(kind)) return fail("구분을 다시 골라 주세요.");

  const r = await ready(["client", "partner", "manager", "owner"], "회원");
  if (r.error) return r.error;

  const { error } = await r.supabase.rpc("save_my_profile", {
    p: {
      name: text(formData, "name", 50),
      phone: text(formData, "phone", 30),
      org: text(formData, "org", 50),
      kind,
      intro: text(formData, "intro", 1000),
      skills: list("skills", 10),
      links,
    },
  });
  if (error) {
    console.error("내 정보 저장 실패", error.code, error.message);
    return fail(explain(error.message, "저장하지 못했습니다. 잠시 뒤에 다시 해 주세요."));
  }
  refresh();
  return { status: "done", message: "내 정보를 저장했습니다." };
}

/** 알림을 읽음으로 바꾸고 그 알림이 가리키는 화면으로 간다 */
export async function openNotice(formData: FormData): Promise<void> {
  const id = Number(text(formData, "id", 20));
  const r = await ready(["client", "partner", "manager", "owner"], "회원");
  if (r.error || !Number.isSafeInteger(id)) redirect("/notifications");

  const { data } = await r.supabase.from("notifications").select("link").eq("id", id).maybeSingle();
  await r.supabase.rpc("read_notifications", { p_ids: [id] });
  const link = data?.link ?? "";
  // 우리 사이트 안의 주소로만 보낸다
  redirect(link.startsWith("/") && !link.startsWith("//") ? link : "/notifications");
}

/** 내 알림을 모두 읽음으로 바꾼다 */
export async function readAllNotices(): Promise<ActionState> {
  const r = await ready(["client", "partner", "manager", "owner"], "회원");
  if (r.error) return r.error;
  const { error } = await r.supabase.rpc("read_notifications", { p_ids: null });
  if (error) {
    console.error("알림 읽음 처리 실패", error.code, error.message);
    return fail("읽음으로 바꾸지 못했습니다. 잠시 뒤에 다시 해 주세요.");
  }
  refresh();
  return { status: "done", message: "모두 읽음으로 바꿨습니다." };
}
