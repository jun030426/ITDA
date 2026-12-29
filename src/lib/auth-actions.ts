"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getViewer } from "./auth";
import { ROLE_HOME, isMemberRole, rolesFor, safeNext } from "./roles";
import { createClient } from "./supabase/server";

export type AuthState = {
  status: "idle" | "error" | "sent" | "done";
  message: string;
  /** 다시 적지 않도록 돌려주는 값. 비밀번호는 돌려주지 않는다 */
  email?: string;
  name?: string;
  role?: "client" | "partner";
};

const NOT_CONNECTED = "아직 회원 저장소가 연결되지 않았습니다. 잠시 뒤에 다시 해 주세요.";
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function text(formData: FormData, key: string, max: number) {
  const v = formData.get(key);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/** 비밀번호는 앞뒤 공백을 지우지 않는다 */
function secret(formData: FormData, key: string) {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
}

/** 인증 메일의 링크가 돌아올 주소 */
async function confirmUrl() {
  const h = await headers();
  const origin =
    h.get("origin") ??
    `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  return `${origin}/auth/confirm`;
}

/** 메일을 보내지 못한 까닭을 쉬운 말로 바꾼다 */
function mailError(code: string | undefined, message?: string): string | null {
  // 메일 발송 서비스(SMTP)가 메일을 받아 주지 않은 경우. 코드 없이 문장만 온다.
  if (!code && message && /error sending .*email/i.test(message)) {
    return "인증 메일을 보내지 못했습니다. 메일 발송 설정에 문제가 있습니다. 매니저에게 알려 주세요.";
  }
  if (code === "email_address_not_authorized") {
    return "지금은 이 주소로 인증 메일을 보낼 수 없습니다. 메일 발송 설정이 끝난 뒤에 가입할 수 있습니다.";
  }
  if (code === "over_email_send_rate_limit") {
    return "인증 메일을 보낼 수 있는 횟수를 넘었습니다. 한 시간쯤 뒤에 다시 해 주세요.";
  }
  if (code === "email_address_invalid") {
    return "이 이메일 주소로는 메일을 보낼 수 없습니다. 주소를 다시 확인해 주세요.";
  }
  return null;
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = text(formData, "email", 254).toLowerCase();
  const password = secret(formData, "password");
  const next = safeNext(text(formData, "next", 300));

  if (!EMAIL_RE.test(email) || !password) {
    return { status: "error", message: "이메일과 비밀번호를 적어 주세요.", email };
  }

  const supabase = await createClient();
  if (!supabase) return { status: "error", message: NOT_CONNECTED, email };

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    if (error?.code === "email_not_confirmed") {
      return {
        status: "error",
        message:
          "이메일 인증이 아직 끝나지 않았습니다. 받은 메일의 링크를 눌러 주세요. 메일이 없으면 회원가입 화면에서 다시 받을 수 있습니다.",
        email,
      };
    }
    if (error && error.code !== "invalid_credentials") {
      console.error("로그인 실패", error.code, error.message);
      return { status: "error", message: "로그인하지 못했습니다. 잠시 뒤에 다시 해 주세요.", email };
    }
    return { status: "error", message: "이메일 또는 비밀번호가 맞지 않습니다.", email };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();
  const role = profile?.role;
  if (!isMemberRole(role)) {
    await supabase.auth.signOut({ scope: "local" });
    return { status: "error", message: "회원 정보를 찾지 못했습니다. 매니저에게 알려 주세요.", email };
  }

  revalidatePath("/", "layout");
  // 가려던 화면이 이 권한으로 볼 수 있는 곳일 때만 그리로 보낸다.
  const needs = next ? rolesFor(next) : null;
  redirect(next && (!needs || needs.includes(role)) ? next : ROLE_HOME[role]);
}

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = text(formData, "email", 254).toLowerCase();
  const password = secret(formData, "password");
  const password2 = secret(formData, "password2");
  const roleValue = formData.get("role");
  const role = roleValue === "partner" ? "partner" : "client";
  const back = { email, role } as const;

  if (roleValue !== "client" && roleValue !== "partner") {
    return { status: "error", message: "의뢰자와 수행자 가운데 하나를 골라 주세요.", ...back };
  }
  if (!EMAIL_RE.test(email)) {
    return { status: "error", message: "이메일 주소를 다시 확인해 주세요.", ...back };
  }
  if (password.length < 8 || password.length > 72) {
    return { status: "error", message: "비밀번호는 8자 이상으로 적어 주세요.", ...back };
  }
  if (password !== password2) {
    return { status: "error", message: "비밀번호 두 칸이 서로 다릅니다.", ...back };
  }

  const supabase = await createClient();
  if (!supabase) return { status: "error", message: NOT_CONNECTED, ...back };

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    // 권한은 DB의 트리거가 정한다. 여기서 보낸 값은 client, partner일 때만 받아들인다.
    options: { emailRedirectTo: await confirmUrl(), data: { role } },
  });

  if (error) {
    const mail = mailError(error.code, error.message);
    if (mail) return { status: "error", message: mail, ...back };
    if (error.code === "user_already_exists") {
      return { status: "error", message: "이미 가입된 이메일입니다. 로그인해 주세요.", ...back };
    }
    if (error.code === "weak_password") {
      return { status: "error", message: "비밀번호가 너무 쉽습니다. 더 길게 적어 주세요.", ...back };
    }
    console.error("회원가입 실패", error.code, error.message);
    return { status: "error", message: "가입하지 못했습니다. 잠시 뒤에 다시 해 주세요.", ...back };
  }

  // 이미 가입된 주소면 슈퍼베이스가 빈 사용자를 돌려준다(주소가 있는지 알려 주지 않으려는 것).
  if (data.user && (data.user.identities?.length ?? 0) === 0) {
    return { status: "error", message: "이미 가입된 이메일입니다. 로그인해 주세요.", ...back };
  }

  // 이메일 인증 없이 가입한다(2026-12-30 결정). 슈퍼베이스의 Confirm email이 꺼져 있으면
  // 가입과 함께 로그인되므로 바로 내 화면으로 보낸다.
  if (data.session) {
    revalidatePath("/", "layout");
    redirect(ROLE_HOME[role]);
  }

  // Confirm email이 켜져 있을 때만 여기로 온다. 그때는 메일의 링크를 눌러야 한다.
  return {
    status: "sent",
    message: "인증 메일을 보냈습니다. 메일의 링크를 누르면 가입이 끝납니다.",
    ...back,
  };
}

export async function resendConfirm(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = text(formData, "email", 254).toLowerCase();
  if (!EMAIL_RE.test(email)) {
    return { status: "error", message: "이메일 주소를 다시 확인해 주세요.", email };
  }
  const supabase = await createClient();
  if (!supabase) return { status: "error", message: NOT_CONNECTED, email };

  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: await confirmUrl() },
  });
  if (error) {
    const mail = mailError(error.code, error.message);
    if (!mail) console.error("인증 메일 다시 보내기 실패", error.code, error.message);
    return {
      status: "error",
      message: mail ?? "메일을 다시 보내지 못했습니다. 잠시 뒤에 다시 해 주세요.",
      email,
    };
  }
  return { status: "sent", message: "인증 메일을 다시 보냈습니다.", email };
}

export async function logout() {
  const supabase = await createClient();
  // 이 기기에서만 로그아웃한다. 다른 기기의 로그인은 그대로 둔다.
  if (supabase) await supabase.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/");
}

/** 대표자가 매니저 계정을 만든다. 권한은 여기서 한 번, DB 함수 안에서 한 번 더 확인한다 */
export async function createManager(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const name = text(formData, "name", 50);
  const email = text(formData, "email", 254).toLowerCase();
  const password = secret(formData, "password");
  const back = { name, email };

  const viewer = await getViewer();
  if (!viewer || viewer.role !== "owner") {
    return { status: "error", message: "대표자만 매니저 계정을 만들 수 있습니다.", ...back };
  }
  if (!name) return { status: "error", message: "매니저 이름을 적어 주세요.", ...back };
  if (!EMAIL_RE.test(email)) {
    return { status: "error", message: "이메일 주소를 다시 확인해 주세요.", ...back };
  }
  if (password.length < 8 || password.length > 72) {
    return { status: "error", message: "처음 비밀번호는 8자 이상으로 적어 주세요.", ...back };
  }

  const supabase = await createClient();
  if (!supabase) return { status: "error", message: NOT_CONNECTED, ...back };

  const { error } = await supabase.rpc("create_manager_account", {
    p_email: email,
    p_password: password,
    p_name: name,
  });
  if (error) {
    if (error.message.includes("email_taken")) {
      return { status: "error", message: "이미 쓰이고 있는 이메일입니다.", ...back };
    }
    if (error.message.includes("owner_only")) {
      return { status: "error", message: "대표자만 매니저 계정을 만들 수 있습니다.", ...back };
    }
    if (error.message.includes("invalid_email") || error.message.includes("weak_password")) {
      return { status: "error", message: "이메일과 비밀번호를 다시 확인해 주세요.", ...back };
    }
    console.error("매니저 계정 만들기 실패", error.code, error.message);
    return { status: "error", message: "계정을 만들지 못했습니다. 잠시 뒤에 다시 해 주세요.", ...back };
  }

  revalidatePath("/owner/managers");
  return {
    status: "done",
    message: `${name} 매니저 계정을 만들었습니다. 이메일(${email})과 처음 비밀번호를 매니저에게 직접 알려 주세요.`,
  };
}
