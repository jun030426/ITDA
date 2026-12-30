-- 플랫폼에 필요한 나머지 자료.
--   1) 회원 정보(연락처, 소개)      2) 상담 신청 처리
--   3) 지급 단계                    4) 납기와 납기 연장
--   5) 소스코드·계정 인도           6) 점검 화면(캡처) 파일
--   7) 프로젝트 기록                8) 알림
--
-- 지급 단계의 수와 비율은 정해진 값이 없다. 프로젝트마다 매니저가 적고, 적지 않으면 한 번에 지급한다.
-- 지급은 여전히 승인 기록만 남긴다. 이 사이트에서 실제 돈은 오가지 않는다.
-- 표는 읽기만 열어 둔다. 넣기와 고치기는 모두 아래 함수와 트리거가 한다.
--
-- 실제 DB에는 이 파일을 세 번에 나눠 넣었다(이름: platform_complete_1_tables, _2_triggers, _3_functions).
-- 내용은 이 파일과 같다.

-- ===== 1) 회원 정보 =====

alter table public.profiles
  add column phone text not null default '' check (char_length(phone) <= 30),
  -- 상호나 소속.
  add column org text not null default '' check (char_length(org) <= 50),
  add column kind text not null default '' check (kind in ('', '개인', '개인사업자', '법인')),
  add column intro text not null default '' check (char_length(intro) <= 1000),
  add column skills text[] not null default '{}' check (cardinality(skills) <= 10),
  -- 만든 것을 볼 수 있는 주소.
  add column links text[] not null default '{}' check (cardinality(links) <= 5),
  add column updated_at timestamptz;

create function private.save_my_profile(p jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_kind text := coalesce(p ->> 'kind', '');
  v_skills text[];
  v_links text[];
begin
  if v_uid is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if v_kind not in ('', '개인', '개인사업자', '법인') then
    raise exception 'bad_kind' using errcode = '22023';
  end if;

  select coalesce(array_agg(t), '{}') into v_skills
  from (
    select left(trim(x), 20) as t
    from jsonb_array_elements_text(
      case when jsonb_typeof(p -> 'skills') = 'array' then p -> 'skills' else '[]'::jsonb end
    ) as x
    where trim(x) <> ''
    limit 10
  ) s;

  select coalesce(array_agg(t), '{}') into v_links
  from (
    select left(trim(x), 300) as t
    from jsonb_array_elements_text(
      case when jsonb_typeof(p -> 'links') = 'array' then p -> 'links' else '[]'::jsonb end
    ) as x
    where trim(x) ~* '^https?://'
    limit 5
  ) s;

  update public.profiles
  set name = nullif(left(trim(coalesce(p ->> 'name', '')), 50), ''),
      phone = left(trim(coalesce(p ->> 'phone', '')), 30),
      org = left(trim(coalesce(p ->> 'org', '')), 50),
      kind = v_kind,
      intro = left(trim(coalesce(p ->> 'intro', '')), 1000),
      skills = v_skills,
      links = v_links,
      updated_at = now()
  where id = v_uid;
  if not found then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
end;
$$;

-- 지원할 때의 소개와 기술을 지원서에 함께 남긴다. 추천받은 의뢰자가 지원서에서 본다.
alter table public.applications
  add column partner_intro text not null default '' check (char_length(partner_intro) <= 1000),
  add column partner_skills text[] not null default '{}' check (cardinality(partner_skills) <= 10);

-- ===== 2) 상담 신청 처리 =====

alter table public.consultations
  -- 로그인한 사람이 신청했으면 그 계정. 매니저가 프로젝트를 등록할 때 계정을 찾기 쉽다.
  add column user_id uuid references public.profiles (id) on delete set null,
  -- 매니저가 적는 메모.
  add column memo text not null default '' check (char_length(memo) <= 1000),
  add column handled_by uuid references public.profiles (id) on delete set null,
  add column handled_at timestamptz,
  -- 이 상담으로 등록한 프로젝트.
  add column project_id uuid references public.projects (id) on delete set null,
  -- 개인정보 수집·이용에 동의한 때.
  add column agreed_at timestamptz;

create index consultations_user_idx on public.consultations (user_id);
create index consultations_handled_by_idx on public.consultations (handled_by);
create index consultations_project_idx on public.consultations (project_id);

drop policy "consultations_insert_new_only" on public.consultations;

create policy "consultations_insert_new_only"
  on public.consultations
  for insert
  to anon, authenticated
  with check (
    status = 'new' and memo = '' and handled_by is null and handled_at is null and project_id is null
    and (user_id is null or user_id = (select auth.uid()))
  );

-- 매니저는 모두, 신청한 사람은 자기 것만 읽는다.
drop policy "consultations_select_for_staff" on public.consultations;

create policy "consultations_select_staff_or_own"
  on public.consultations
  for select
  to authenticated
  using (user_id = (select auth.uid()) or (select private.is_staff()));

create function private.handle_consultation(p_id uuid, p_status text, p_memo text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not private.is_staff() then
    raise exception 'staff_only' using errcode = '42501';
  end if;
  if p_status not in ('new', 'contacted', 'registered', 'closed') then
    raise exception 'bad_status' using errcode = '22023';
  end if;
  update public.consultations
  set status = p_status,
      memo = left(trim(coalesce(p_memo, '')), 1000),
      handled_by = (select auth.uid()),
      handled_at = now()
  where id = p_id;
  if not found then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
end;
$$;

-- ===== 3) 지급 단계 =====

create table public.project_stages (
  project_id uuid not null references public.projects (id) on delete cascade,
  no smallint not null check (no between 1 and 10),
  name text not null check (char_length(name) between 1 and 30),
  -- 계약 금액 가운데 이 단계에서 지급하는 비율(%). 한 프로젝트의 합은 100.
  percent smallint not null check (percent between 1 and 100),
  primary key (project_id, no)
);

comment on table public.project_stages is '프로젝트의 지급 단계. 나누지 않으면 한 줄(100%)';

-- 이미 있는 프로젝트는 한 번에 지급하는 것으로 둔다.
insert into public.project_stages (project_id, no, name, percent)
select id, 1, '지급', 100 from public.projects;

alter table public.payments drop constraint payments_amount_manwon_check;
alter table public.payments
  add constraint payments_amount_manwon_check check (amount_manwon between 0 and 1000000);

alter table public.project_tasks
  add column stage_no smallint not null default 1,
  add constraint project_tasks_stage_fkey
    foreign key (project_id, stage_no) references public.project_stages (project_id, no) on delete cascade;

create index project_tasks_stage_idx on public.project_tasks (project_id, stage_no);

-- ===== 4) 납기와 납기 연장 =====

alter table public.contracts
  -- 납기. 계약한 날에 기간을 더한 날이고, 연장되면 뒤로 간다.
  add column due_date date,
  -- 계약할 때의 수수료(수행자 부담)와 부가세(의뢰자 부담) 비율.
  add column fee_percent smallint not null default 15 check (fee_percent between 0 and 100),
  add column vat_percent smallint not null default 10 check (vat_percent between 0 and 100);

update public.contracts
set due_date = (signed_at at time zone 'Asia/Seoul')::date + period_days
where due_date is null;

create table public.deadline_extensions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  project_id uuid not null references public.projects (id) on delete cascade,
  days smallint not null check (days between 1 and 365),
  reason text not null check (char_length(reason) between 1 and 300),
  -- late_check: 의뢰자 확인이 확인 기한보다 늦어 저절로 늘어남, manual: 매니저가 적음
  kind text not null default 'manual' check (kind in ('late_check', 'manual')),
  created_by uuid references public.profiles (id) on delete set null
);

comment on table public.deadline_extensions is '납기를 늘린 기록. 의뢰자 쪽 지연만큼 납기가 늘어난다';

create index deadline_extensions_project_idx on public.deadline_extensions (project_id);
create index deadline_extensions_created_by_idx on public.deadline_extensions (created_by);

-- ===== 5) 소스코드·계정 인도 =====

create table public.handovers (
  project_id uuid primary key references public.projects (id) on delete cascade,
  -- 넘긴 것의 목록. [{ "name": "소스코드", "how": "어떻게 넘겼는지" }] 비밀번호는 적지 않는다.
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  note text not null default '' check (char_length(note) <= 500),
  sent_at timestamptz not null default now(),
  sent_by uuid references public.profiles (id) on delete set null,
  -- 의뢰자가 받았다고 확인한 때.
  received_at timestamptz
);

comment on table public.handovers is '마지막 지급 승인 뒤 수행자가 소스코드와 계정을 넘긴 기록';

create index handovers_sent_by_idx on public.handovers (sent_by);

-- ===== 6) 점검 화면 파일 =====

create table public.check_files (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  task_id uuid not null references public.project_tasks (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  -- 저장소(check-shots) 안의 자리. "프로젝트/항목/파일 이름"
  path text not null unique check (char_length(path) between 1 and 300),
  created_by uuid references public.profiles (id) on delete set null
);

comment on table public.check_files is '매니저가 항목을 점검하며 남긴 화면 캡처';

create index check_files_task_idx on public.check_files (task_id);
create index check_files_project_idx on public.check_files (project_id);
create index check_files_created_by_idx on public.check_files (created_by);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('check-shots', 'check-shots', false, 4194304, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy "check_shots_insert_staff"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'check-shots' and (select private.is_staff()));

-- 계약을 볼 수 있는 사람(의뢰자, 계약한 수행자, 매니저)만 캡처를 본다. 첫 폴더 이름이 프로젝트 아이디다.
create policy "check_shots_select_party"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'check-shots'
    and (
      (select private.is_staff())
      or exists (
        select 1 from public.contracts c
        where c.project_id::text = (storage.foldername(objects.name))[1]
      )
    )
  );

create policy "check_shots_delete_staff"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'check-shots' and (select private.is_staff()));

-- ===== 7) 프로젝트 기록 =====

create table public.project_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  project_id uuid not null references public.projects (id) on delete cascade,
  kind text not null check (char_length(kind) between 1 and 30),
  -- 화면에 그대로 보여 주는 한 줄. 이메일 같은 개인 정보는 넣지 않는다.
  detail text not null check (char_length(detail) between 1 and 300),
  actor_id uuid references public.profiles (id) on delete set null,
  actor_role text
);

comment on table public.project_events is '프로젝트에서 누가 언제 무엇을 했는지의 기록';

create index project_events_project_idx on public.project_events (project_id, created_at);
create index project_events_actor_idx on public.project_events (actor_id);

-- ===== 8) 알림 =====

create table public.notifications (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  project_id uuid references public.projects (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  -- 누르면 가는 사이트 안의 주소.
  link text not null default '' check (char_length(link) <= 200),
  read_at timestamptz
);

comment on table public.notifications is '사이트 안에서 보는 알림';

create index notifications_user_idx on public.notifications (user_id, read_at);
create index notifications_project_idx on public.notifications (project_id);

-- ===== 읽기 규칙 =====

alter table public.project_stages enable row level security;
alter table public.deadline_extensions enable row level security;
alter table public.handovers enable row level security;
alter table public.check_files enable row level security;
alter table public.project_events enable row level security;
alter table public.notifications enable row level security;

revoke all on table
  public.project_stages, public.deadline_extensions, public.handovers,
  public.check_files, public.project_events, public.notifications
from anon, authenticated;

grant select on table public.project_stages to anon, authenticated;
grant select on table
  public.deadline_extensions, public.handovers, public.check_files,
  public.project_events, public.notifications
to authenticated;

create policy "project_stages_select_with_project"
  on public.project_stages
  for select
  to anon, authenticated
  using (exists (select 1 from public.projects p where p.id = project_stages.project_id));

create policy "deadline_extensions_select_with_contract"
  on public.deadline_extensions
  for select
  to authenticated
  using (exists (select 1 from public.contracts c where c.project_id = deadline_extensions.project_id));

create policy "handovers_select_with_contract"
  on public.handovers
  for select
  to authenticated
  using (exists (select 1 from public.contracts c where c.project_id = handovers.project_id));

create policy "check_files_select_with_contract"
  on public.check_files
  for select
  to authenticated
  using (exists (select 1 from public.contracts c where c.project_id = check_files.project_id));

-- 기록은 매니저, 그 프로젝트의 의뢰자, 계약한 수행자가 본다.
create policy "project_events_select_party"
  on public.project_events
  for select
  to authenticated
  using (
    (select private.is_staff())
    or exists (
      select 1 from public.projects p
      where p.id = project_events.project_id and p.client_id = (select auth.uid())
    )
    or exists (
      select 1 from public.contracts c
      where c.project_id = project_events.project_id and c.partner_id = (select auth.uid())
    )
  );

create policy "notifications_select_own"
  on public.notifications
  for select
  to authenticated
  using (user_id = (select auth.uid()));

-- ===== 기록과 알림을 남기는 트리거 =====

create function private.log_event(p_project uuid, p_kind text, p_detail text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.project_events (project_id, kind, detail, actor_id, actor_role)
  select p_project, p_kind, left(p_detail, 300), (select auth.uid()),
         (select role from public.profiles where id = (select auth.uid()))
  where not (select is_sample from public.projects where id = p_project);
$$;

-- 자기가 한 일은 자기에게 알리지 않는다.
create function private.notify(p_user uuid, p_project uuid, p_title text, p_link text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (user_id, project_id, title, link)
  select p_user, p_project, left(p_title, 200), p_link
  where p_user is not null and p_user is distinct from (select auth.uid());
$$;

-- 새 상담 신청은 매니저와 대표자 모두에게 알린다.
create function private.on_consultation_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notifications (user_id, title, link)
  select id, '새 상담 신청이 들어왔습니다.', '/manager/consults'
  from public.profiles
  where role in ('manager', 'owner');
  return new;
end;
$$;

create trigger consultations_after_insert
  after insert on public.consultations
  for each row execute function private.on_consultation_insert();

create function private.on_project_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.is_sample then
    return new;
  end if;
  if tg_op = 'INSERT' then
    perform private.log_event(new.id, 'registered', '매니저가 프로젝트를 등록했습니다.');
    perform private.notify(new.client_id, new.id,
      '매니저가 프로젝트를 등록했습니다. 내용을 확인해 주세요.', '/client/confirm?p=' || new.id);
  elsif new.status is distinct from old.status then
    if new.status = 'open' and old.status = 'pending_client' then
      perform private.log_event(new.id, 'confirmed', '의뢰자가 등록 내용을 확인해 공고가 공개됐습니다.');
      perform private.notify(new.created_by, new.id,
        '의뢰자가 등록 내용을 확인했습니다. 공고가 공개됐습니다.', '/manager/projects');
    elsif new.status = 'recommended' then
      perform private.log_event(new.id, 'recommended', '매니저가 지원자를 추천했습니다.');
      perform private.notify(new.client_id, new.id,
        '추천 지원자가 도착했습니다. 비교하고 계약할 곳을 골라 주세요.', '/client/applicants?p=' || new.id);
    elsif new.status = 'done' then
      perform private.log_event(new.id, 'completed', '모든 지급 승인이 끝났습니다.');
    end if;
  end if;
  return new;
end;
$$;

create trigger projects_after_change
  after insert or update of status on public.projects
  for each row execute function private.on_project_change();

create function private.on_application_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_manager uuid;
begin
  if tg_op = 'INSERT' then
    select created_by into v_manager from public.projects where id = new.project_id;
    perform private.log_event(new.project_id, 'applied', '수행자 한 곳이 지원했습니다.');
    perform private.notify(v_manager, new.project_id,
      '지원서가 들어왔습니다.', '/manager/applicants?p=' || new.project_id);
  elsif new.status is distinct from old.status then
    perform private.notify(new.partner_id, new.project_id,
      case new.status
        when 'recommended' then '매니저가 의뢰자에게 추천했습니다. 의뢰자가 고르고 있습니다.'
        when 'not_recommended' then '이번에는 추천되지 않았습니다.'
        when 'selected' then '의뢰자가 계약했습니다. 작업을 시작해 주세요.'
        when 'not_selected' then '의뢰자가 다른 곳과 계약했습니다.'
        else '지원서의 상태가 바뀌었습니다.'
      end,
      case when new.status = 'selected'
        then '/partner/progress?p=' || new.project_id
        else '/partner/progress'
      end);
  end if;
  return new;
end;
$$;

create trigger applications_after_change
  after insert or update of status on public.applications
  for each row execute function private.on_application_change();

create function private.on_contract_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_manager uuid;
begin
  select created_by into v_manager from public.projects where id = new.project_id;
  perform private.log_event(new.project_id, 'contracted', '의뢰자가 수행자와 계약했습니다.');
  perform private.notify(v_manager, new.project_id,
    '의뢰자가 계약했습니다. 수행자가 작업을 시작합니다.', '/manager/projects');
  return new;
end;
$$;

create trigger contracts_after_insert
  after insert on public.contracts
  for each row execute function private.on_contract_insert();

create function private.on_task_check_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_no smallint;
  v_name text;
  v_who uuid;
  v_result text;
begin
  select no, name into v_no, v_name from public.project_tasks where id = new.task_id;

  if new.state = 'checking' and old.state = 'working' then
    select created_by into v_who from public.projects where id = new.project_id;
    perform private.log_event(new.project_id, 'check_requested',
      v_no || '번 항목(' || v_name || ')의 확인을 수행자가 요청했습니다.');
    perform private.notify(v_who, new.project_id,
      '수행자가 ' || v_no || '번 항목의 확인을 요청했습니다.', '/manager/review?p=' || new.project_id);

  elsif new.state = 'done'
    and (old.state <> 'done' or new.result is distinct from old.result or new.note is distinct from old.note) then
    v_result := case new.result when 'pass' then '확인됨' else '확인 필요' end;
    select partner_id into v_who from public.contracts where project_id = new.project_id;
    perform private.log_event(new.project_id, 'checked',
      v_no || '번 항목(' || v_name || ')을 매니저가 점검했습니다: ' || v_result);
    perform private.notify(v_who, new.project_id,
      '매니저가 ' || v_no || '번 항목을 점검했습니다: ' || v_result, '/partner/progress?p=' || new.project_id);
  end if;
  return new;
end;
$$;

create trigger task_checks_after_update
  after update on public.task_checks
  for each row execute function private.on_task_check_change();

create function private.on_payment_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_client uuid;
  v_manager uuid;
  v_partner uuid;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;
  select client_id, created_by into v_client, v_manager from public.projects where id = new.project_id;
  select partner_id into v_partner from public.contracts where project_id = new.project_id;

  if new.status = 'requested' then
    perform private.log_event(new.project_id, 'reported',
      '매니저가 완료 보고를 보냈습니다(' || new.label || '). 확인 기한은 '
      || to_char(new.due_date, 'YYYY-MM-DD') || '까지입니다.');
    perform private.notify(v_client, new.project_id,
      '완료 보고가 도착했습니다(' || new.label || '). ' || to_char(new.due_date, 'YYYY-MM-DD')
      || '까지 확인하고 지급을 결정해 주세요.', '/client/report?p=' || new.project_id);

  elsif new.status = 'approved' then
    perform private.log_event(new.project_id, 'approved', '의뢰자가 지급을 승인했습니다(' || new.label || ').');
    perform private.notify(v_partner, new.project_id,
      '의뢰자가 지급을 승인했습니다(' || new.label || ').', '/partner/progress?p=' || new.project_id);
    perform private.notify(v_manager, new.project_id,
      '의뢰자가 지급을 승인했습니다(' || new.label || ').', '/manager/review?p=' || new.project_id);

  elsif new.status = 'waiting' and old.status = 'requested' then
    perform private.log_event(new.project_id, 'revise_requested', '의뢰자가 수정을 요청했습니다(' || new.label || ').');
    perform private.notify(v_partner, new.project_id,
      '의뢰자가 수정을 요청했습니다. 확인이 필요한 항목을 고쳐 주세요.', '/partner/progress?p=' || new.project_id);
    perform private.notify(v_manager, new.project_id,
      '의뢰자가 수정을 요청했습니다(' || new.label || ').', '/manager/review?p=' || new.project_id);
  end if;
  return new;
end;
$$;

create trigger payments_after_update
  after update of status on public.payments
  for each row execute function private.on_payment_change();

create function private.on_extension_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_client uuid;
  v_partner uuid;
begin
  select client_id, partner_id into v_client, v_partner from public.contracts where project_id = new.project_id;
  perform private.log_event(new.project_id, 'extended', '납기가 ' || new.days || '일 늘어났습니다. ' || new.reason);
  perform private.notify(v_client, new.project_id,
    '납기가 ' || new.days || '일 늘어났습니다.', '/client/progress?p=' || new.project_id);
  perform private.notify(v_partner, new.project_id,
    '납기가 ' || new.days || '일 늘어났습니다.', '/partner/progress?p=' || new.project_id);
  return new;
end;
$$;

create trigger deadline_extensions_after_insert
  after insert on public.deadline_extensions
  for each row execute function private.on_extension_insert();

create function private.on_handover_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_client uuid;
  v_partner uuid;
  v_manager uuid;
begin
  select client_id, partner_id into v_client, v_partner from public.contracts where project_id = new.project_id;
  select created_by into v_manager from public.projects where id = new.project_id;

  if tg_op = 'INSERT' then
    perform private.log_event(new.project_id, 'handover_sent', '수행자가 소스코드와 계정을 넘겼다고 알렸습니다.');
    perform private.notify(v_client, new.project_id,
      '수행자가 소스코드와 계정을 넘겼습니다. 받았는지 확인해 주세요.', '/client/progress?p=' || new.project_id);
    perform private.notify(v_manager, new.project_id,
      '수행자가 소스코드와 계정을 넘겼다고 알렸습니다.', '/manager/review?p=' || new.project_id);
  elsif new.received_at is not null and old.received_at is null then
    perform private.log_event(new.project_id, 'handover_received', '의뢰자가 소스코드와 계정을 받았다고 확인했습니다.');
    perform private.notify(v_partner, new.project_id,
      '의뢰자가 소스코드와 계정을 받았다고 확인했습니다.', '/partner/progress?p=' || new.project_id);
    perform private.notify(v_manager, new.project_id,
      '의뢰자가 소스코드와 계정을 받았다고 확인했습니다.', '/manager/review?p=' || new.project_id);
  end if;
  return new;
end;
$$;

create trigger handovers_after_change
  after insert or update on public.handovers
  for each row execute function private.on_handover_change();

revoke all on function private.log_event(uuid, text, text) from public;
revoke all on function private.notify(uuid, uuid, text, text) from public;
revoke all on function private.on_consultation_insert() from public;
revoke all on function private.on_project_change() from public;
revoke all on function private.on_application_change() from public;
revoke all on function private.on_contract_insert() from public;
revoke all on function private.on_task_check_change() from public;
revoke all on function private.on_payment_change() from public;
revoke all on function private.on_extension_insert() from public;
revoke all on function private.on_handover_change() from public;

-- ===== 바뀐 쓰기 함수 =====

-- 등록: 지급 단계와 항목별 단계를 함께 받는다. 상담 신청에서 왔으면 그 신청을 "등록함"으로 바꾼다.
create or replace function private.register_project(p jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_client_id uuid;
  v_client_email text;
  v_tasks jsonb := coalesce(p -> 'tasks', '[]'::jsonb);
  v_stages jsonb := case
    when jsonb_typeof(p -> 'stages') = 'array' then
      case when jsonb_array_length(p -> 'stages') > 0 then p -> 'stages' end
  end;
  v_task jsonb;
  v_stage jsonb;
  v_stage_count integer;
  v_pct integer;
  v_sum integer := 0;
  v_task_stage integer;
  v_tags text[];
  v_no integer := 0;
  v_id uuid;
  v_consult uuid := case
    when coalesce(p ->> 'consultation_id', '') ~ '^[0-9a-fA-F-]{36}$' then (p ->> 'consultation_id')::uuid
  end;
begin
  if v_uid is null or not private.is_staff() then
    raise exception 'staff_only' using errcode = '42501';
  end if;

  select id, email into v_client_id, v_client_email
  from public.profiles
  where lower(email) = lower(trim(coalesce(p ->> 'client_email', ''))) and role = 'client';
  if v_client_id is null then
    raise exception 'client_not_found' using errcode = '22023';
  end if;

  if jsonb_typeof(v_tasks) <> 'array'
     or jsonb_array_length(v_tasks) < 1 or jsonb_array_length(v_tasks) > 30 then
    raise exception 'tasks_required' using errcode = '22023';
  end if;

  -- 단계를 적지 않으면 한 번에 지급한다.
  if v_stages is null then
    v_stages := jsonb_build_array(jsonb_build_object('name', '지급', 'percent', 100));
  end if;
  v_stage_count := jsonb_array_length(v_stages);
  if v_stage_count > 10 then
    raise exception 'bad_stages' using errcode = '22023';
  end if;
  for v_stage in select * from jsonb_array_elements(v_stages) loop
    v_pct := case
      when coalesce(v_stage ->> 'percent', '') ~ '^[0-9]{1,3}$' then (v_stage ->> 'percent')::integer
      else 0
    end;
    if trim(coalesce(v_stage ->> 'name', '')) = '' or v_pct < 1 or v_pct > 100 then
      raise exception 'bad_stages' using errcode = '22023';
    end if;
    v_sum := v_sum + v_pct;
  end loop;
  if v_sum <> 100 then
    raise exception 'bad_stages' using errcode = '22023';
  end if;

  select coalesce(array_agg(t), '{}') into v_tags
  from (
    select left(trim(x), 20) as t
    from jsonb_array_elements_text(
      case when jsonb_typeof(p -> 'tags') = 'array' then p -> 'tags' else '[]'::jsonb end
    ) as x
    where trim(x) <> ''
    limit 5
  ) s;

  insert into public.projects (
    status, category, title, summary, tags, amount_manwon, period_days, start_date, deadline,
    client_id, client_label, client_kind, is_gov_funded, consult_date, created_by
  )
  values (
    'pending_client',
    p ->> 'category',
    trim(coalesce(p ->> 'title', '')),
    trim(coalesce(p ->> 'summary', '')),
    v_tags,
    (p ->> 'amount_manwon')::integer,
    (p ->> 'period_days')::integer,
    nullif(p ->> 'start_date', '')::date,
    nullif(p ->> 'deadline', '')::date,
    v_client_id,
    private.mask_email(v_client_email),
    left(trim(coalesce(p ->> 'client_kind', '')), 20),
    coalesce((p ->> 'is_gov_funded')::boolean, false),
    nullif(p ->> 'consult_date', '')::date,
    v_uid
  )
  returning id into v_id;

  for v_stage in select * from jsonb_array_elements(v_stages) loop
    v_no := v_no + 1;
    insert into public.project_stages (project_id, no, name, percent)
    values (v_id, v_no, left(trim(v_stage ->> 'name'), 30), (v_stage ->> 'percent')::smallint);
  end loop;

  v_no := 0;
  for v_task in select * from jsonb_array_elements(v_tasks) loop
    v_no := v_no + 1;
    v_task_stage := case
      when coalesce(v_task ->> 'stage', '') ~ '^[0-9]{1,2}$' then (v_task ->> 'stage')::integer
      else 1
    end;
    if v_task_stage < 1 or v_task_stage > v_stage_count then
      raise exception 'bad_stages' using errcode = '22023';
    end if;
    insert into public.project_tasks (project_id, no, name, how, stage_no)
    values (
      v_id, v_no, trim(coalesce(v_task ->> 'name', '')), trim(coalesce(v_task ->> 'how', '')), v_task_stage
    );
  end loop;

  -- 단계마다 과업 항목이 하나는 있어야 그 단계의 완료 보고를 보낼 수 있다.
  if exists (
    select 1 from public.project_stages s
    where s.project_id = v_id
      and not exists (
        select 1 from public.project_tasks t where t.project_id = v_id and t.stage_no = s.no
      )
  ) then
    raise exception 'stage_without_task' using errcode = '22023';
  end if;

  if v_consult is not null then
    update public.consultations
    set status = 'registered', project_id = v_id, handled_by = v_uid, handled_at = now()
    where id = v_consult;
  end if;

  return v_id;
end;
$$;

-- 지원: 수행자의 소개와 기술을 지원서에 함께 남긴다.
create or replace function private.apply_to_project(
  p_project uuid,
  p_amount integer,
  p_period integer,
  p_kind text,
  p_experience text,
  p_answers jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_me public.profiles%rowtype;
  v_project public.projects%rowtype;
  v_task record;
  v_answer jsonb;
  v_clean jsonb := '[]'::jsonb;
  v_id uuid;
begin
  select * into v_me from public.profiles where id = v_uid and role = 'partner';
  if not found then
    raise exception 'partner_only' using errcode = '42501';
  end if;

  select * into v_project from public.projects where id = p_project for update;
  if not found or v_project.is_sample or v_project.status <> 'open'
     or (v_project.deadline is not null and v_project.deadline < private.today()) then
    raise exception 'not_open' using errcode = '22023';
  end if;

  if jsonb_typeof(p_answers) is distinct from 'array' then
    raise exception 'answers_required' using errcode = '22023';
  end if;

  for v_task in
    select no from public.project_tasks where project_id = p_project order by no
  loop
    select a into v_answer
    from jsonb_array_elements(p_answers) as a
    where (a ->> 'no') = v_task.no::text
    limit 1;
    if v_answer is null or (v_answer ->> 'answer') not in ('ok', 'change') then
      raise exception 'answers_required' using errcode = '22023';
    end if;
    if (v_answer ->> 'answer') = 'change' and trim(coalesce(v_answer ->> 'memo', '')) = '' then
      raise exception 'memo_required' using errcode = '22023';
    end if;
    v_clean := v_clean || jsonb_build_object(
      'no', v_task.no,
      'answer', v_answer ->> 'answer',
      'memo', case
        when (v_answer ->> 'answer') = 'change' then left(trim(v_answer ->> 'memo'), 300)
        else ''
      end
    );
  end loop;

  begin
    insert into public.applications (
      project_id, partner_id, partner_label, partner_kind,
      amount_manwon, period_days, experience, answers, partner_intro, partner_skills
    )
    values (
      p_project, v_uid, private.mask_email(v_me.email), p_kind,
      p_amount, p_period, left(trim(coalesce(p_experience, '')), 1000), v_clean,
      v_me.intro, v_me.skills
    )
    returning id into v_id;
  exception when unique_violation then
    raise exception 'already_applied' using errcode = '23505';
  end;

  update public.projects set applicant_count = applicant_count + 1 where id = p_project;
  return v_id;
end;
$$;

-- 확인 요청: 앞 단계가 의뢰자 확인을 기다리는 동안에도 다음 단계의 항목은 요청할 수 있다.
create or replace function private.request_check(p_task uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.task_checks tc
  set state = 'checking', requested_at = now()
  from public.contracts c, public.projects p, public.project_tasks t, public.payments pay
  where tc.task_id = p_task
    and tc.state = 'working'
    and c.project_id = tc.project_id
    and c.partner_id = (select auth.uid())
    and p.id = tc.project_id
    and p.status in ('in_progress', 'reported')
    and t.id = tc.task_id
    and pay.project_id = t.project_id
    and pay.stage_no = t.stage_no
    and pay.status = 'waiting';
  if not found then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
end;
$$;

-- 계약: 납기를 정하고, 지급 단계마다 지급 줄을 만든다. 마지막 단계가 나머지 금액을 받는다.
create or replace function private.sign_contract(p_application uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_app public.applications%rowtype;
  v_stage record;
  v_last smallint;
  v_left integer;
  v_amount integer;
begin
  select a.* into v_app
  from public.applications a
  join public.projects p on p.id = a.project_id
  where a.id = p_application
    and a.status = 'recommended'
    and p.client_id = v_uid
    and p.status = 'recommended'
  for update of p;
  if not found then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  insert into public.contracts (
    project_id, application_id, client_id, partner_id, partner_label, amount_manwon, period_days, due_date
  )
  values (
    v_app.project_id, v_app.id, v_uid, v_app.partner_id, v_app.partner_label,
    v_app.amount_manwon, v_app.period_days, private.today() + v_app.period_days
  );

  update public.applications
  set status = case when id = v_app.id then 'selected' else 'not_selected' end
  where project_id = v_app.project_id and status = 'recommended';

  insert into public.task_checks (task_id, project_id)
  select id, project_id from public.project_tasks where project_id = v_app.project_id;

  select max(no) into v_last from public.project_stages where project_id = v_app.project_id;
  v_left := v_app.amount_manwon;
  for v_stage in
    select no, name, percent from public.project_stages where project_id = v_app.project_id order by no
  loop
    if v_stage.no = v_last then
      v_amount := v_left;
    else
      v_amount := floor(v_app.amount_manwon * v_stage.percent / 100.0)::integer;
    end if;
    v_left := v_left - v_amount;
    insert into public.payments (project_id, stage_no, label, amount_manwon)
    values (v_app.project_id, v_stage.no, v_stage.name, v_amount);
  end loop;

  update public.projects set status = 'in_progress' where id = v_app.project_id;
  return v_app.project_id;
end;
$$;

-- 점검: 아직 완료 보고를 보내지 않은 단계의 항목만 적거나 고친다.
create or replace function private.save_check(p_task uuid, p_result text, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_note text := left(trim(coalesce(p_note, '')), 500);
begin
  if (select auth.uid()) is null or not private.is_staff() then
    raise exception 'staff_only' using errcode = '42501';
  end if;
  if p_result not in ('pass', 'check') then
    raise exception 'bad_result' using errcode = '22023';
  end if;
  if p_result = 'check' and v_note = '' then
    raise exception 'note_required' using errcode = '22023';
  end if;

  update public.task_checks tc
  set state = 'done', result = p_result, note = v_note,
      checked_at = now(), checked_by = (select auth.uid())
  from public.projects p
  where tc.task_id = p_task
    and tc.state in ('checking', 'done')
    and p.id = tc.project_id
    and p.status in ('in_progress', 'reported')
    and exists (
      select 1
      from public.project_tasks t
      join public.payments pay on pay.project_id = t.project_id and pay.stage_no = t.stage_no
      where t.id = tc.task_id and pay.status = 'waiting'
    );
  if not found then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
end;
$$;

-- 완료 보고: 아직 보고하지 않은 가장 앞 단계의 항목이 모두 점검되면 그 단계를 보고한다.
create or replace function private.send_report(p_project uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_check_days smallint;
  v_stage smallint;
begin
  if (select auth.uid()) is null or not private.is_staff() then
    raise exception 'staff_only' using errcode = '42501';
  end if;

  perform 1 from public.projects where id = p_project and status = 'in_progress' for update;
  if not found then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  select min(stage_no) into v_stage
  from public.payments where project_id = p_project and status = 'waiting';
  if v_stage is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  if exists (
    select 1
    from public.task_checks tc
    join public.project_tasks t on t.id = tc.task_id
    where tc.project_id = p_project and t.stage_no = v_stage and tc.state <> 'done'
  ) then
    raise exception 'checks_not_done' using errcode = '22023';
  end if;

  select check_days into v_check_days from public.contracts where project_id = p_project;

  update public.payments
  set status = 'requested', requested_at = now(), due_date = private.today() + v_check_days
  where project_id = p_project and stage_no = v_stage;

  update public.projects set status = 'reported' where id = p_project;
end;
$$;

-- 지급 결정: 보고받은 단계를 승인하거나 수정을 요청한다.
-- 확인 기한보다 늦게 결정하면 늦은 날수만큼 납기가 늘어난다.
create or replace function private.decide_payment(p_project uuid, p_decision text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pay public.payments%rowtype;
  v_late integer;
begin
  perform 1 from public.projects
  where id = p_project and client_id = (select auth.uid()) and status = 'reported'
  for update;
  if not found then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  select * into v_pay
  from public.payments
  where project_id = p_project and status = 'requested'
  order by stage_no
  limit 1;
  if not found then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  if p_decision not in ('approve', 'revise') then
    raise exception 'bad_decision' using errcode = '22023';
  end if;
  if p_decision = 'revise' and not exists (
    select 1
    from public.task_checks tc
    join public.project_tasks t on t.id = tc.task_id
    where tc.project_id = p_project and t.stage_no = v_pay.stage_no and tc.result = 'check'
  ) then
    raise exception 'nothing_to_revise' using errcode = '22023';
  end if;

  v_late := least(private.today() - v_pay.due_date, 365);
  if v_late > 0 then
    insert into public.deadline_extensions (project_id, days, reason, kind, created_by)
    values (
      p_project, v_late, '의뢰자 확인이 확인 기한보다 ' || v_late || '일 늦었습니다.', 'late_check',
      (select auth.uid())
    );
    update public.contracts set due_date = due_date + v_late where project_id = p_project;
  end if;

  if p_decision = 'approve' then
    update public.payments set status = 'approved', decided_at = now() where id = v_pay.id;
    if exists (select 1 from public.payments where project_id = p_project and status = 'waiting') then
      update public.projects set status = 'in_progress' where id = p_project;
    else
      update public.projects set status = 'done' where id = p_project;
    end if;

  else
    -- 확인이 필요했던 항목만 수행자에게 돌려보낸다. 매니저가 적은 말은 남겨 둔다.
    update public.task_checks tc
    set state = 'working', requested_at = null
    from public.project_tasks t
    where t.id = tc.task_id
      and tc.project_id = p_project
      and t.stage_no = v_pay.stage_no
      and tc.result = 'check';
    update public.payments
    set status = 'waiting', requested_at = null, due_date = null,
        revision_count = revision_count + 1
    where id = v_pay.id;
    update public.projects set status = 'in_progress' where id = p_project;
  end if;
end;
$$;

-- ===== 새 쓰기 함수 =====

-- 매니저가 납기를 늘린다(의뢰자 쪽 사정으로 늦어진 날수).
create function private.extend_deadline(p_project uuid, p_days integer, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := left(trim(coalesce(p_reason, '')), 300);
begin
  if (select auth.uid()) is null or not private.is_staff() then
    raise exception 'staff_only' using errcode = '42501';
  end if;
  if p_days is null or p_days < 1 or p_days > 365 then
    raise exception 'bad_days' using errcode = '22023';
  end if;
  if v_reason = '' then
    raise exception 'reason_required' using errcode = '22023';
  end if;

  update public.contracts c
  set due_date = c.due_date + p_days
  from public.projects p
  where c.project_id = p_project and p.id = c.project_id and p.status in ('in_progress', 'reported');
  if not found then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  insert into public.deadline_extensions (project_id, days, reason, kind, created_by)
  values (p_project, p_days, v_reason, 'manual', (select auth.uid()));
end;
$$;

-- 수행자가 마지막 지급 승인 뒤에 넘긴 것을 적는다. 의뢰자가 받았다고 확인하기 전에는 고쳐 적을 수 있다.
create function private.send_handover(p_project uuid, p_items jsonb, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_clean jsonb;
begin
  perform 1
  from public.contracts c
  join public.projects p on p.id = c.project_id
  where c.project_id = p_project and c.partner_id = v_uid and p.status = 'done';
  if not found then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if exists (select 1 from public.handovers where project_id = p_project and received_at is not null) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'items_required' using errcode = '22023';
  end if;

  select coalesce(jsonb_agg(x), '[]'::jsonb) into v_clean
  from (
    select jsonb_build_object(
      'name', left(trim(i ->> 'name'), 80),
      'how', left(trim(coalesce(i ->> 'how', '')), 300)
    ) as x
    from jsonb_array_elements(p_items) as i
    where trim(coalesce(i ->> 'name', '')) <> ''
    limit 20
  ) s;
  if jsonb_array_length(v_clean) < 1 then
    raise exception 'items_required' using errcode = '22023';
  end if;

  insert into public.handovers (project_id, items, note, sent_by)
  values (p_project, v_clean, left(trim(coalesce(p_note, '')), 500), v_uid)
  on conflict (project_id) do update
  set items = excluded.items, note = excluded.note, sent_at = now(), sent_by = excluded.sent_by;
end;
$$;

create function private.confirm_handover(p_project uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.handovers h
  set received_at = now()
  from public.projects p
  where h.project_id = p_project
    and p.id = h.project_id
    and p.client_id = (select auth.uid())
    and h.received_at is null;
  if not found then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
end;
$$;

-- 매니저가 올린 점검 화면을 항목에 붙인다. 파일은 먼저 저장소에 올린다.
create function private.add_check_file(p_task uuid, p_path text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_project uuid;
  v_id uuid;
begin
  if (select auth.uid()) is null or not private.is_staff() then
    raise exception 'staff_only' using errcode = '42501';
  end if;

  select tc.project_id into v_project
  from public.task_checks tc
  join public.projects p on p.id = tc.project_id
  join public.project_tasks t on t.id = tc.task_id
  join public.payments pay on pay.project_id = t.project_id and pay.stage_no = t.stage_no
  where tc.task_id = p_task and p.status in ('in_progress', 'reported') and pay.status = 'waiting';
  if v_project is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if p_path is null or p_path not like v_project::text || '/' || p_task::text || '/%' then
    raise exception 'bad_path' using errcode = '22023';
  end if;
  if (select count(*) from public.check_files where task_id = p_task) >= 5 then
    raise exception 'too_many_files' using errcode = '22023';
  end if;

  insert into public.check_files (task_id, project_id, path, created_by)
  values (p_task, v_project, p_path, (select auth.uid()))
  returning id into v_id;
  return v_id;
end;
$$;

-- 붙인 화면을 뗀다. 저장소의 파일은 사이트가 이어서 지운다.
create function private.remove_check_file(p_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_path text;
begin
  if (select auth.uid()) is null or not private.is_staff() then
    raise exception 'staff_only' using errcode = '42501';
  end if;
  delete from public.check_files where id = p_id returning path into v_path;
  if v_path is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  return v_path;
end;
$$;

-- 알림을 읽음으로 바꾼다. 아이디를 주지 않으면 내 알림을 모두 읽음으로 바꾼다.
create function private.read_notifications(p_ids bigint[])
returns void
language sql
security definer
set search_path = ''
as $$
  update public.notifications
  set read_at = now()
  where user_id = (select auth.uid())
    and read_at is null
    and (p_ids is null or id = any (p_ids));
$$;

revoke all on function private.save_my_profile(jsonb) from public;
revoke all on function private.handle_consultation(uuid, text, text) from public;
revoke all on function private.extend_deadline(uuid, integer, text) from public;
revoke all on function private.send_handover(uuid, jsonb, text) from public;
revoke all on function private.confirm_handover(uuid) from public;
revoke all on function private.add_check_file(uuid, text) from public;
revoke all on function private.remove_check_file(uuid) from public;
revoke all on function private.read_notifications(bigint[]) from public;

grant execute on function private.save_my_profile(jsonb) to authenticated;
grant execute on function private.handle_consultation(uuid, text, text) to authenticated;
grant execute on function private.extend_deadline(uuid, integer, text) to authenticated;
grant execute on function private.send_handover(uuid, jsonb, text) to authenticated;
grant execute on function private.confirm_handover(uuid) to authenticated;
grant execute on function private.add_check_file(uuid, text) to authenticated;
grant execute on function private.remove_check_file(uuid) to authenticated;
grant execute on function private.read_notifications(bigint[]) to authenticated;

-- 사이트가 부르는 문. 권한 검사는 private 함수 안에서 한다.
create function public.save_my_profile(p jsonb)
returns void language sql security invoker set search_path = ''
as $$ select private.save_my_profile(p); $$;

create function public.handle_consultation(p_id uuid, p_status text, p_memo text)
returns void language sql security invoker set search_path = ''
as $$ select private.handle_consultation(p_id, p_status, p_memo); $$;

create function public.extend_deadline(p_project uuid, p_days integer, p_reason text)
returns void language sql security invoker set search_path = ''
as $$ select private.extend_deadline(p_project, p_days, p_reason); $$;

create function public.send_handover(p_project uuid, p_items jsonb, p_note text)
returns void language sql security invoker set search_path = ''
as $$ select private.send_handover(p_project, p_items, p_note); $$;

create function public.confirm_handover(p_project uuid)
returns void language sql security invoker set search_path = ''
as $$ select private.confirm_handover(p_project); $$;

create function public.add_check_file(p_task uuid, p_path text)
returns uuid language sql security invoker set search_path = ''
as $$ select private.add_check_file(p_task, p_path); $$;

create function public.remove_check_file(p_id uuid)
returns text language sql security invoker set search_path = ''
as $$ select private.remove_check_file(p_id); $$;

create function public.read_notifications(p_ids bigint[])
returns void language sql security invoker set search_path = ''
as $$ select private.read_notifications(p_ids); $$;

revoke all on function public.save_my_profile(jsonb) from public, anon;
revoke all on function public.handle_consultation(uuid, text, text) from public, anon;
revoke all on function public.extend_deadline(uuid, integer, text) from public, anon;
revoke all on function public.send_handover(uuid, jsonb, text) from public, anon;
revoke all on function public.confirm_handover(uuid) from public, anon;
revoke all on function public.add_check_file(uuid, text) from public, anon;
revoke all on function public.remove_check_file(uuid) from public, anon;
revoke all on function public.read_notifications(bigint[]) from public, anon;

grant execute on function public.save_my_profile(jsonb) to authenticated;
grant execute on function public.handle_consultation(uuid, text, text) to authenticated;
grant execute on function public.extend_deadline(uuid, integer, text) to authenticated;
grant execute on function public.send_handover(uuid, jsonb, text) to authenticated;
grant execute on function public.confirm_handover(uuid) to authenticated;
grant execute on function public.add_check_file(uuid, text) to authenticated;
grant execute on function public.remove_check_file(uuid) to authenticated;
grant execute on function public.read_notifications(bigint[]) to authenticated;
