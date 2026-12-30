-- 점검 화면(캡처)은 의뢰자가 보고 지급을 결정하는 근거다.
-- 완료 보고를 보낸 뒤에는 뗄 수 없게 하고, 표에 붙어 있는 파일은 저장소에서 바로 지울 수 없게 한다.

create or replace function private.remove_check_file(p_id uuid)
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

  -- 아직 완료 보고를 보내지 않은 단계의 항목에 붙은 화면만 뗄 수 있다.
  delete from public.check_files cf
  using public.project_tasks t, public.projects p, public.payments pay
  where cf.id = p_id
    and t.id = cf.task_id
    and p.id = cf.project_id
    and pay.project_id = t.project_id and pay.stage_no = t.stage_no
    and p.status in ('in_progress', 'reported')
    and pay.status = 'waiting'
  returning cf.path into v_path;
  if v_path is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  return v_path;
end;
$$;

-- 저장소의 파일은 표에서 뗀 뒤에만(또는 붙이지 못한 채 남은 것만) 지울 수 있다.
drop policy "check_shots_delete_staff" on storage.objects;

create policy "check_shots_delete_staff"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'check-shots'
    and (select private.is_staff())
    and not exists (select 1 from public.check_files cf where cf.path = storage.objects.name)
  );
