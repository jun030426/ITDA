-- 프로젝트, 지원, 계약, 항목별 점검, 지급.
--
-- 흐름:
--   매니저가 등록(pending_client) → 의뢰자가 확인(open) → 수행자가 지원
--   → 매니저가 추천(recommended) → 의뢰자가 계약(in_progress)
--   → 수행자가 항목마다 확인 요청 → 매니저가 점검 → 매니저가 완료 보고(reported)
--   → 의뢰자가 지급 승인(done) 또는 수정 요청(in_progress로 돌아감)
--
-- 사이트는 표를 읽기만 한다. 넣기와 고치기는 모두 아래 함수가 한다.
-- 함수는 private에 두고(권한을 함수 안에서 확인), public에는 부르는 문만 둔다.
-- 지급은 승인했다는 기록만 남긴다. 이 사이트에서 실제 돈은 오가지 않는다.
-- 지급 단계 수와 비율은 아직 정해지지 않았다. 지금은 프로젝트마다 한 줄(1단계)만 만든다.

-- 매니저 또는 대표자인지.
create function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select role in ('manager', 'owner') from public.profiles where id = (select auth.uid())),
    false
  );
$$;

revoke all on function private.is_staff() from public;
grant execute on function private.is_staff() to authenticated;

-- 오늘 날짜(한국 시각).
create function private.today()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Asia/Seoul')::date;
$$;

revoke all on function private.today() from public;
grant execute on function private.today() to authenticated;

-- 이메일을 가린 이름. 앞 두 글자만 남긴다.
create function private.mask_email(p_email text)
returns text
language sql
immutable
set search_path = ''
as $$
  select left(split_part(coalesce(p_email, ''), '@', 1), 2) || '****';
$$;

revoke all on function private.mask_email(text) from public;

-- 매니저도 회원을 볼 수 있어야 의뢰자·수행자에게 연락한다.
drop policy "profiles_select_all_for_owner" on public.profiles;

create policy "profiles_select_all_for_staff"
  on public.profiles
  for select
  to authenticated
  using ((select private.is_staff()));

-- 매니저는 상담 신청을 사이트에서 읽는다.
grant select on table public.consultations to authenticated;

create policy "consultations_select_for_staff"
  on public.consultations
  for select
  to authenticated
  using ((select private.is_staff()));

-- ---------- 프로젝트 ----------

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  status text not null default 'pending_client'
    check (status in ('pending_client', 'open', 'closed', 'recommended', 'in_progress', 'reported', 'done')),
  -- 예시 공고. 화면에 "예시"라고 표시하고 지원을 받지 않는다.
  is_sample boolean not null default false,
  category text not null check (category in ('웹', '앱', '업무 프로그램')),
  title text not null check (char_length(title) between 1 and 80),
  summary text not null check (char_length(summary) between 1 and 1000),
  tags text[] not null default '{}' check (cardinality(tags) <= 5),
  -- 예상 금액. 만 원 단위, 부가세 별도.
  amount_manwon integer not null check (amount_manwon between 1 and 1000000),
  period_days integer not null check (period_days between 1 and 1000),
  start_date date,
  -- 지원 마감일.
  deadline date,
  -- 예시 공고에서만 쓴다. 마감까지 남은 날을 고정해서 보여 준다.
  sample_days_left smallint check (sample_days_left is null or sample_days_left between 0 and 60),
  applicant_count integer not null default 0 check (applicant_count >= 0),
  client_id uuid references public.profiles (id) on delete set null,
  -- 누구나 보는 화면에는 가린 이름만 나간다.
  client_label text not null check (char_length(client_label) between 1 and 20),
  client_kind text not null default '' check (char_length(client_kind) <= 20),
  is_gov_funded boolean not null default false,
  consult_date date,
  created_by uuid references public.profiles (id) on delete set null
);

comment on table public.projects is '매니저가 의뢰자와 상담한 뒤 등록한 프로젝트';

create index projects_status_idx on public.projects (status);
create index projects_client_idx on public.projects (client_id);
create index projects_created_by_idx on public.projects (created_by);

create table public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  no smallint not null check (no between 1 and 30),
  name text not null check (char_length(name) between 1 and 80),
  -- 개발을 몰라도 따라 할 수 있는 확인 방법.
  how text not null check (char_length(how) between 1 and 300),
  unique (project_id, no)
);

comment on table public.project_tasks is '프로젝트의 과업 항목과 확인 방법';

-- ---------- 지원 ----------

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  project_id uuid not null references public.projects (id) on delete cascade,
  partner_id uuid not null references public.profiles (id) on delete cascade,
  partner_label text not null check (char_length(partner_label) between 1 and 20),
  partner_kind text not null check (partner_kind in ('개인', '법인')),
  amount_manwon integer not null check (amount_manwon between 1 and 1000000),
  period_days integer not null check (period_days between 1 and 1000),
  experience text not null default '' check (char_length(experience) <= 1000),
  -- 과업 항목마다의 답. [{ "no": 1, "answer": "ok" | "change", "memo": "" }]
  answers jsonb not null default '[]'::jsonb check (jsonb_typeof(answers) = 'array'),
  status text not null default 'submitted'
    check (status in ('submitted', 'recommended', 'not_recommended', 'selected', 'not_selected')),
  unique (project_id, partner_id)
);

comment on table public.applications is '수행자가 낸 지원서';

create index applications_partner_idx on public.applications (partner_id);

-- ---------- 계약 ----------

create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  signed_at timestamptz not null default now(),
  project_id uuid not null unique references public.projects (id) on delete cascade,
  application_id uuid not null unique references public.applications (id) on delete cascade,
  client_id uuid not null references public.profiles (id) on delete restrict,
  partner_id uuid not null references public.profiles (id) on delete restrict,
  partner_label text not null,
  amount_manwon integer not null check (amount_manwon between 1 and 1000000),
  period_days integer not null check (period_days between 1 and 1000),
  -- 확인 기한(일). 계약서에 적는다.
  check_days smallint not null default 10 check (check_days between 1 and 60)
);

comment on table public.contracts is '의뢰자가 추천받은 수행자 가운데 한 곳과 맺은 계약';

create index contracts_client_idx on public.contracts (client_id);
create index contracts_partner_idx on public.contracts (partner_id);

-- ---------- 항목별 진행과 점검 ----------

create table public.task_checks (
  task_id uuid primary key references public.project_tasks (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  -- working: 수행자가 작업 중, checking: 매니저가 점검할 차례, done: 점검 끝남
  state text not null default 'working' check (state in ('working', 'checking', 'done')),
  -- pass: 확인됨, check: 확인 필요
  result text check (result in ('pass', 'check')),
  -- 매니저가 의뢰자에게 전하는 말.
  note text not null default '' check (char_length(note) <= 500),
  requested_at timestamptz,
  checked_at timestamptz,
  checked_by uuid references public.profiles (id) on delete set null
);

comment on table public.task_checks is '계약한 프로젝트의 항목별 진행 상태와 매니저 점검 결과';

create index task_checks_project_idx on public.task_checks (project_id);
create index task_checks_checked_by_idx on public.task_checks (checked_by);

-- ---------- 지급 ----------

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  stage_no smallint not null default 1 check (stage_no between 1 and 20),
  label text not null default '지급' check (char_length(label) between 1 and 30),
  amount_manwon integer not null check (amount_manwon between 1 and 1000000),
  -- waiting: 아직 요청 전, requested: 의뢰자 확인을 기다림, approved: 지급 승인함
  status text not null default 'waiting' check (status in ('waiting', 'requested', 'approved')),
  requested_at timestamptz,
  -- 확인 기한이 끝나는 날.
  due_date date,
  decided_at timestamptz,
  -- 의뢰자가 수정을 요청한 횟수.
  revision_count smallint not null default 0 check (revision_count >= 0),
  unique (project_id, stage_no)
);

comment on table public.payments is '지급 승인 기록. 실제 돈은 이 사이트에서 오가지 않는다';

-- ---------- 읽기 규칙 ----------

alter table public.projects enable row level security;
alter table public.project_tasks enable row level security;
alter table public.applications enable row level security;
alter table public.contracts enable row level security;
alter table public.task_checks enable row level security;
alter table public.payments enable row level security;

revoke all on table
  public.projects, public.project_tasks, public.applications,
  public.contracts, public.task_checks, public.payments
from anon, authenticated;

grant select on table public.projects, public.project_tasks to anon, authenticated;
grant select on table public.applications, public.contracts, public.task_checks, public.payments
  to authenticated;

-- 의뢰자가 확인하기 전의 프로젝트는 그 의뢰자와 매니저만 본다. 그 뒤로는 누구나 본다.
create policy "projects_select_public"
  on public.projects
  for select
  to anon
  using (status <> 'pending_client');

create policy "projects_select_member"
  on public.projects
  for select
  to authenticated
  using (
    status <> 'pending_client'
    or client_id = (select auth.uid())
    or (select private.is_staff())
  );

-- 과업 항목은 프로젝트를 볼 수 있는 사람이 본다.
create policy "project_tasks_select_with_project"
  on public.project_tasks
  for select
  to anon, authenticated
  using (exists (select 1 from public.projects p where p.id = project_tasks.project_id));

-- 지원서: 낸 수행자, 매니저, 그리고 추천받은 뒤의 의뢰자.
create policy "applications_select_party"
  on public.applications
  for select
  to authenticated
  using (
    partner_id = (select auth.uid())
    or (select private.is_staff())
    or (
      status in ('recommended', 'selected', 'not_selected')
      and exists (
        select 1 from public.projects p
        where p.id = applications.project_id and p.client_id = (select auth.uid())
      )
    )
  );

create policy "contracts_select_party"
  on public.contracts
  for select
  to authenticated
  using (
    client_id = (select auth.uid())
    or partner_id = (select auth.uid())
    or (select private.is_staff())
  );

-- 점검과 지급은 계약을 볼 수 있는 사람이 본다.
create policy "task_checks_select_with_contract"
  on public.task_checks
  for select
  to authenticated
  using (exists (select 1 from public.contracts c where c.project_id = task_checks.project_id));

create policy "payments_select_with_contract"
  on public.payments
  for select
  to authenticated
  using (exists (select 1 from public.contracts c where c.project_id = payments.project_id));

-- ---------- 쓰기 함수 ----------

-- 매니저가 프로젝트를 등록한다. 의뢰자가 확인하기 전까지는 공개되지 않는다.
create function private.register_project(p jsonb)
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
  v_task jsonb;
  v_tags text[];
  v_no integer := 0;
  v_id uuid;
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

  for v_task in select * from jsonb_array_elements(v_tasks) loop
    v_no := v_no + 1;
    insert into public.project_tasks (project_id, no, name, how)
    values (v_id, v_no, trim(coalesce(v_task ->> 'name', '')), trim(coalesce(v_task ->> 'how', '')));
  end loop;

  return v_id;
end;
$$;

-- 의뢰자가 등록 내용을 확인하면 공개된다.
create function private.confirm_project(p_project uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.projects
  set status = 'open'
  where id = p_project
    and client_id = (select auth.uid())
    and status = 'pending_client'
    and not is_sample;
  if not found then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
end;
$$;

-- 수행자가 지원한다. 과업 항목마다 답이 있어야 한다.
create function private.apply_to_project(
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
  v_email text;
  v_project public.projects%rowtype;
  v_task record;
  v_answer jsonb;
  v_clean jsonb := '[]'::jsonb;
  v_id uuid;
begin
  select email into v_email from public.profiles where id = v_uid and role = 'partner';
  if v_email is null then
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
      amount_manwon, period_days, experience, answers
    )
    values (
      p_project, v_uid, private.mask_email(v_email), p_kind,
      p_amount, p_period, left(trim(coalesce(p_experience, '')), 1000), v_clean
    )
    returning id into v_id;
  exception when unique_violation then
    raise exception 'already_applied' using errcode = '23505';
  end;

  update public.projects set applicant_count = applicant_count + 1 where id = p_project;
  return v_id;
end;
$$;

-- 매니저가 지원자 가운데 추천할 곳을 고른다. 고르면 모집이 끝난다.
create function private.recommend_applicants(p_project uuid, p_applications uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer := coalesce(cardinality(p_applications), 0);
  v_found integer;
begin
  if (select auth.uid()) is null or not private.is_staff() then
    raise exception 'staff_only' using errcode = '42501';
  end if;
  if v_count < 1 or v_count > 4 then
    raise exception 'pick_1_to_4' using errcode = '22023';
  end if;

  perform 1 from public.projects
  where id = p_project and status in ('open', 'closed') and not is_sample
  for update;
  if not found then
    raise exception 'not_open' using errcode = '22023';
  end if;

  select count(*) into v_found
  from public.applications
  where project_id = p_project and status = 'submitted' and id = any (p_applications);
  if v_found <> v_count then
    raise exception 'bad_applications' using errcode = '22023';
  end if;

  update public.applications
  set status = case when id = any (p_applications) then 'recommended' else 'not_recommended' end
  where project_id = p_project and status = 'submitted';

  update public.projects set status = 'recommended' where id = p_project;
end;
$$;

-- 의뢰자가 추천받은 곳 가운데 한 곳과 계약한다.
create function private.sign_contract(p_application uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_app public.applications%rowtype;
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
    project_id, application_id, client_id, partner_id, partner_label, amount_manwon, period_days
  )
  values (
    v_app.project_id, v_app.id, v_uid, v_app.partner_id, v_app.partner_label,
    v_app.amount_manwon, v_app.period_days
  );

  update public.applications
  set status = case when id = v_app.id then 'selected' else 'not_selected' end
  where project_id = v_app.project_id and status = 'recommended';

  insert into public.task_checks (task_id, project_id)
  select id, project_id from public.project_tasks where project_id = v_app.project_id;

  insert into public.payments (project_id, stage_no, label, amount_manwon)
  values (v_app.project_id, 1, '지급', v_app.amount_manwon);

  update public.projects set status = 'in_progress' where id = v_app.project_id;
  return v_app.project_id;
end;
$$;

-- 수행자가 끝낸 항목의 확인을 매니저에게 요청한다.
create function private.request_check(p_task uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.task_checks tc
  set state = 'checking', requested_at = now()
  from public.contracts c, public.projects p
  where tc.task_id = p_task
    and tc.state = 'working'
    and c.project_id = tc.project_id
    and c.partner_id = (select auth.uid())
    and p.id = tc.project_id
    and p.status = 'in_progress';
  if not found then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
end;
$$;

-- 매니저가 항목을 점검한 결과를 적는다. 확인 필요일 때는 본 것을 꼭 적는다.
create function private.save_check(p_task uuid, p_result text, p_note text)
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
    and p.status = 'in_progress';
  if not found then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
end;
$$;

-- 모든 항목의 점검이 끝나면 매니저가 의뢰자에게 완료 보고를 보낸다. 확인 기한이 이날부터 센다.
create function private.send_report(p_project uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_check_days smallint;
begin
  if (select auth.uid()) is null or not private.is_staff() then
    raise exception 'staff_only' using errcode = '42501';
  end if;

  perform 1 from public.projects where id = p_project and status = 'in_progress' for update;
  if not found then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if exists (select 1 from public.task_checks where project_id = p_project and state <> 'done') then
    raise exception 'checks_not_done' using errcode = '22023';
  end if;

  select check_days into v_check_days from public.contracts where project_id = p_project;

  update public.payments
  set status = 'requested', requested_at = now(), due_date = private.today() + v_check_days
  where project_id = p_project and status = 'waiting';

  update public.projects set status = 'reported' where id = p_project;
end;
$$;

-- 의뢰자가 지급을 승인하거나, 확인이 필요한 항목을 고쳐 달라고 요청한다.
create function private.decide_payment(p_project uuid, p_decision text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1 from public.projects
  where id = p_project and client_id = (select auth.uid()) and status = 'reported'
  for update;
  if not found then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  if p_decision = 'approve' then
    update public.payments
    set status = 'approved', decided_at = now()
    where project_id = p_project and status = 'requested';
    update public.projects set status = 'done' where id = p_project;

  elsif p_decision = 'revise' then
    if not exists (
      select 1 from public.task_checks where project_id = p_project and result = 'check'
    ) then
      raise exception 'nothing_to_revise' using errcode = '22023';
    end if;
    -- 확인이 필요했던 항목만 수행자에게 돌려보낸다. 매니저가 적은 말은 남겨 둔다.
    update public.task_checks
    set state = 'working', requested_at = null
    where project_id = p_project and result = 'check';
    update public.payments
    set status = 'waiting', requested_at = null, due_date = null,
        revision_count = revision_count + 1
    where project_id = p_project and status = 'requested';
    update public.projects set status = 'in_progress' where id = p_project;

  else
    raise exception 'bad_decision' using errcode = '22023';
  end if;
end;
$$;

revoke all on function private.register_project(jsonb) from public;
revoke all on function private.confirm_project(uuid) from public;
revoke all on function private.apply_to_project(uuid, integer, integer, text, text, jsonb) from public;
revoke all on function private.recommend_applicants(uuid, uuid[]) from public;
revoke all on function private.sign_contract(uuid) from public;
revoke all on function private.request_check(uuid) from public;
revoke all on function private.save_check(uuid, text, text) from public;
revoke all on function private.send_report(uuid) from public;
revoke all on function private.decide_payment(uuid, text) from public;

grant execute on function private.register_project(jsonb) to authenticated;
grant execute on function private.confirm_project(uuid) to authenticated;
grant execute on function private.apply_to_project(uuid, integer, integer, text, text, jsonb) to authenticated;
grant execute on function private.recommend_applicants(uuid, uuid[]) to authenticated;
grant execute on function private.sign_contract(uuid) to authenticated;
grant execute on function private.request_check(uuid) to authenticated;
grant execute on function private.save_check(uuid, text, text) to authenticated;
grant execute on function private.send_report(uuid) to authenticated;
grant execute on function private.decide_payment(uuid, text) to authenticated;

-- 사이트가 부르는 문. 권한 검사는 private 함수 안에서 한다.
create function public.register_project(p jsonb)
returns uuid language sql security invoker set search_path = ''
as $$ select private.register_project(p); $$;

create function public.confirm_project(p_project uuid)
returns void language sql security invoker set search_path = ''
as $$ select private.confirm_project(p_project); $$;

create function public.apply_to_project(
  p_project uuid, p_amount integer, p_period integer, p_kind text, p_experience text, p_answers jsonb
)
returns uuid language sql security invoker set search_path = ''
as $$ select private.apply_to_project(p_project, p_amount, p_period, p_kind, p_experience, p_answers); $$;

create function public.recommend_applicants(p_project uuid, p_applications uuid[])
returns void language sql security invoker set search_path = ''
as $$ select private.recommend_applicants(p_project, p_applications); $$;

create function public.sign_contract(p_application uuid)
returns uuid language sql security invoker set search_path = ''
as $$ select private.sign_contract(p_application); $$;

create function public.request_check(p_task uuid)
returns void language sql security invoker set search_path = ''
as $$ select private.request_check(p_task); $$;

create function public.save_check(p_task uuid, p_result text, p_note text)
returns void language sql security invoker set search_path = ''
as $$ select private.save_check(p_task, p_result, p_note); $$;

create function public.send_report(p_project uuid)
returns void language sql security invoker set search_path = ''
as $$ select private.send_report(p_project); $$;

create function public.decide_payment(p_project uuid, p_decision text)
returns void language sql security invoker set search_path = ''
as $$ select private.decide_payment(p_project, p_decision); $$;

revoke all on function public.register_project(jsonb) from public, anon;
revoke all on function public.confirm_project(uuid) from public, anon;
revoke all on function public.apply_to_project(uuid, integer, integer, text, text, jsonb) from public, anon;
revoke all on function public.recommend_applicants(uuid, uuid[]) from public, anon;
revoke all on function public.sign_contract(uuid) from public, anon;
revoke all on function public.request_check(uuid) from public, anon;
revoke all on function public.save_check(uuid, text, text) from public, anon;
revoke all on function public.send_report(uuid) from public, anon;
revoke all on function public.decide_payment(uuid, text) from public, anon;

grant execute on function public.register_project(jsonb) to authenticated;
grant execute on function public.confirm_project(uuid) to authenticated;
grant execute on function public.apply_to_project(uuid, integer, integer, text, text, jsonb) to authenticated;
grant execute on function public.recommend_applicants(uuid, uuid[]) to authenticated;
grant execute on function public.sign_contract(uuid) to authenticated;
grant execute on function public.request_check(uuid) to authenticated;
grant execute on function public.save_check(uuid, text, text) to authenticated;
grant execute on function public.send_report(uuid) to authenticated;
grant execute on function public.decide_payment(uuid, text) to authenticated;
