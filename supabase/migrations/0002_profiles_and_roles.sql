-- 회원과 권한.
-- 권한은 네 가지다: client(의뢰자), partner(수행자), manager(매니저), owner(대표자).
-- 의뢰자와 수행자는 사이트에서 직접 가입한다. 매니저는 대표자가 만들어 준다. 대표자는 DB에서만 만든다.
-- 권한은 public.profiles.role 한 곳에만 둔다. 가입할 때 사용자가 보낸 값(user_metadata)으로는
-- client, partner만 고를 수 있고, manager와 owner는 그 값으로 절대 될 수 없다.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  role text not null default 'client'
    check (role in ('client', 'partner', 'manager', 'owner')),
  name text check (name is null or char_length(name) <= 50),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

comment on table public.profiles is '회원의 권한과 이름. auth.users 한 줄에 하나씩 생긴다';

create index profiles_role_idx on public.profiles (role);

alter table public.profiles enable row level security;

-- 사이트에서는 읽기만 한다. 넣기·고치기·지우기는 아래 함수와 트리거만 한다.
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;

-- 지금 로그인한 사람의 권한. 정책 안에서 profiles를 다시 읽으면 정책이 자기를 부르게 되므로 따로 둔다.
create function private.my_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid());
$$;

revoke all on function private.my_role() from public;
grant execute on function private.my_role() to authenticated;

create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (id = (select auth.uid()));

create policy "profiles_select_all_for_owner"
  on public.profiles
  for select
  to authenticated
  using ((select private.my_role()) = 'owner');

-- 가입하면 profiles에 한 줄을 만든다. 가입할 때 고른 값은 client, partner일 때만 받는다.
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, role)
  values (
    new.id,
    coalesce(new.email, ''),
    case
      when new.raw_user_meta_data ->> 'role' in ('client', 'partner')
        then new.raw_user_meta_data ->> 'role'
      else 'client'
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- 이메일 인증 없이 바로 쓸 수 있는 계정을 만든다. 매니저 발급과 시험 계정에만 쓴다.
-- 아무에게도 실행 권한을 주지 않는다. 아래 create_manager와 DB 관리자만 부른다.
create function private.create_account(
  p_email text,
  p_password text,
  p_role text,
  p_name text,
  p_created_by uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(trim(p_email));
  v_name text := nullif(trim(coalesce(p_name, '')), '');
  v_id uuid := gen_random_uuid();
begin
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 254 then
    raise exception 'invalid_email' using errcode = '22023';
  end if;
  if p_password is null or char_length(p_password) < 8 or char_length(p_password) > 72 then
    raise exception 'weak_password' using errcode = '22023';
  end if;
  if p_role not in ('client', 'partner', 'manager', 'owner') then
    raise exception 'invalid_role' using errcode = '22023';
  end if;
  if exists (select 1 from auth.users where lower(email) = v_email) then
    raise exception 'email_taken' using errcode = '23505';
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  )
  values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
    v_email, extensions.crypt(p_password, extensions.gen_salt('bf', 10)), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(),
    '', '', '', ''
  );

  insert into auth.identities (
    id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
  )
  values (
    gen_random_uuid(), v_id, v_id::text, 'email',
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true, 'phone_verified', false),
    now(), now(), now()
  );

  -- 트리거가 만든 줄에 권한과 이름을 적는다.
  update public.profiles
  set role = p_role, name = v_name, created_by = p_created_by
  where id = v_id;

  return v_id;
end;
$$;

revoke all on function private.create_account(text, text, text, text, uuid) from public;

-- 대표자만 매니저 계정을 만든다.
create function private.create_manager(p_email text, p_password text, p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or coalesce(private.my_role(), '') <> 'owner' then
    raise exception 'owner_only' using errcode = '42501';
  end if;
  return private.create_account(p_email, p_password, 'manager', p_name, (select auth.uid()));
end;
$$;

revoke all on function private.create_manager(text, text, text) from public;
grant execute on function private.create_manager(text, text, text) to authenticated;

-- 사이트가 부르는 문. 권한 검사는 private.create_manager 안에서 한다.
create function public.create_manager_account(p_email text, p_password text, p_name text)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.create_manager(p_email, p_password, p_name);
$$;

revoke all on function public.create_manager_account(text, text, text) from public, anon;
grant execute on function public.create_manager_account(text, text, text) to authenticated;
