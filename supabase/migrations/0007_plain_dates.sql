-- 기록과 알림에 적는 확인 기한을 "1월 9일"처럼 읽기 쉬운 날짜로 적는다.

create or replace function private.on_payment_change()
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
      || to_char(new.due_date, 'FMMM"월" FMDD"일"') || '까지입니다.');
    perform private.notify(v_client, new.project_id,
      '완료 보고가 도착했습니다(' || new.label || '). ' || to_char(new.due_date, 'FMMM"월" FMDD"일"')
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
