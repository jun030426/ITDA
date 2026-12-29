-- 상담 신청을 담는 표.
-- 사이트의 "상담 신청" 양식이 여기에 한 줄씩 넣는다.
-- 누구나 넣을 수는 있지만, 읽기·고치기·지우기는 사이트에서 할 수 없다(매니저는 슈퍼베이스 대시보드에서 본다).

create table public.consultations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  wish text not null check (char_length(wish) between 1 and 2000),
  name text not null check (char_length(name) between 1 and 50),
  phone text not null check (char_length(phone) between 1 and 30),
  contact_time text check (contact_time is null or char_length(contact_time) <= 100),
  is_gov_funded boolean not null default false,
  status text not null default 'new'
    check (status in ('new', 'contacted', 'registered', 'closed'))
);

comment on table public.consultations is '의뢰자가 사이트에서 남긴 상담 신청';

alter table public.consultations enable row level security;

revoke all on table public.consultations from anon, authenticated;
grant insert on table public.consultations to anon, authenticated;

create policy "consultations_insert_new_only"
  on public.consultations
  for insert
  to anon, authenticated
  with check (status = 'new');
