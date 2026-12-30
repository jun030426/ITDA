"use client";

import { ActionForm } from "@/components/action-form";
import { Field, INPUT_CLS, TextArea } from "@/components/ui";
import { saveProfile } from "@/lib/project-actions";
import { MEMBER_KINDS } from "@/lib/labels";
import type { MyProfile } from "@/lib/projects";
import type { MemberRole } from "@/lib/roles";

/** 내 정보를 고치는 양식. 수행자에게는 소개·기술·만든 것 주소 칸이 더 나온다 */
export function ProfileForm({ profile, role }: { profile: MyProfile; role: MemberRole }) {
  const member = role === "client" || role === "partner";
  return (
    <ActionForm action={saveProfile} submitLabel="내 정보 저장하기" pendingLabel="저장하는 중">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="이름" name="name" defaultValue={profile.name} autoComplete="name" placeholder="예: 김이다" />
        <Field
          label="연락처"
          name="phone"
          type="tel"
          defaultValue={profile.phone}
          autoComplete="tel"
          placeholder="예: 010-0000-0000"
        />
      </div>
      {member ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="상호 또는 소속" name="org" defaultValue={profile.org} placeholder="없으면 비워 둡니다" />
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium">구분</span>
            <select name="kind" defaultValue={profile.kind} className={INPUT_CLS}>
              <option value="">고르지 않음</option>
              {MEMBER_KINDS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : null}
      {role === "partner" ? (
        <>
          <TextArea
            label="소개"
            name="intro"
            rows={5}
            defaultValue={profile.intro}
            placeholder="어떤 일을 해 왔는지 적습니다. 지원서에 함께 붙습니다"
          />
          <Field
            label="다루는 기술"
            name="skills"
            defaultValue={profile.skills.join(", ")}
            placeholder="예: 웹, 앱, 관리자 화면"
            hint="쉼표로 나눠 10개까지 적습니다. 지원서에 함께 붙습니다."
          />
          <Field
            label="만든 것을 볼 수 있는 주소"
            name="links"
            defaultValue={profile.links.join(", ")}
            placeholder="예: https://example.com"
            hint="쉼표로 나눠 5개까지 적습니다. 매니저만 봅니다."
          />
        </>
      ) : null}
    </ActionForm>
  );
}
