"use server";

import { getViewer } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";
import { createClient } from "@/lib/supabase/server";

export type ConsultValues = {
  wish: string;
  name: string;
  phone: string;
  contactTime: string;
  isGovFunded: boolean;
  agreed: boolean;
};

export type ConsultState = {
  status: "idle" | "saved" | "not-connected" | "invalid" | "error";
  message: string;
  /** 저장하지 못했을 때 적은 내용을 그대로 돌려준다. 다시 적지 않게 하려는 것이다 */
  values?: ConsultValues;
};

function text(formData: FormData, key: string, max: number) {
  const v = formData.get(key);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/** 상담 신청을 저장한다. 저장소가 연결되지 않았으면 저장하지 않고 그렇게 알린다 */
export async function submitConsult(
  _prev: ConsultState,
  formData: FormData,
): Promise<ConsultState> {
  const wish = text(formData, "wish", 2000);
  const name = text(formData, "name", 50);
  const phone = text(formData, "phone", 30);
  const contactTime = text(formData, "contactTime", 100);
  const isGovFunded = formData.get("isGovFunded") === "on";
  const agreed = formData.get("agree") === "on";

  const values: ConsultValues = { wish, name, phone, contactTime, isGovFunded, agreed };

  if (!wish || !name || !phone) {
    return {
      values,
      status: "invalid",
      message: "만들고 싶은 것, 이름, 연락처를 적어 주세요.",
    };
  }
  if (!agreed) {
    return {
      values,
      status: "invalid",
      message: "연락을 드리려면 개인정보 수집·이용 동의가 필요합니다.",
    };
  }

  // 로그인한 사람이 신청하면 그 계정을 함께 남긴다. 매니저가 프로젝트를 등록할 때 계정을 찾기 쉽다
  const viewer = await getViewer();
  const supabase = viewer ? await createClient() : getSupabase();
  if (!supabase) {
    return {
      values,
      status: "not-connected",
      message:
        "아직 저장소가 연결되지 않아 신청이 저장되지 않았습니다. 준비가 끝나면 다시 신청해 주세요.",
    };
  }

  const { error } = await supabase.from("consultations").insert({
    wish,
    name,
    phone,
    contact_time: contactTime || null,
    is_gov_funded: isGovFunded,
    user_id: viewer?.id ?? null,
    agreed_at: new Date().toISOString(),
  });

  if (error) {
    console.error("상담 신청 저장 실패", error.message);
    return {
      values,
      status: "error",
      message: "신청을 저장하지 못했습니다. 잠시 뒤에 다시 시도해 주세요.",
    };
  }

  return {
    status: "saved",
    message: "상담 신청을 받았습니다. 매니저가 연락드리겠습니다.",
  };
}
