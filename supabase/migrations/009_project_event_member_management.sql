create or replace function check_registration() returns trigger language plpgsql security definer set search_path = public as $$
declare e events;
begin
  if new.status <> 'registered' then return new; end if;
  select * into e from events where id = new.event_id for update;
  if not found then raise exception 'Event not found'; end if;
  if e.status <> 'published' or (not e.requires_registration and not is_admin()) then
    raise exception 'Registration is not open for this event';
  end if;
  if e.registration_limit is not null and (select count(*) from event_registrations
      where event_id = e.id and status = 'registered' and user_id <> new.user_id) >= e.registration_limit then
    raise exception 'This event is full';
  end if;
  return new;
end $$;

create policy admin_add on event_registrations for insert to authenticated
  with check (is_admin());
create policy admin_update on event_registrations for update to authenticated
  using (is_admin()) with check (is_admin());

create or replace function on_member_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare msg text;
begin
  if new.status = 'invited' then msg := 'You’re invited to join ';
  elsif tg_op = 'INSERT' and new.status = 'active' and new.user_id is distinct from auth.uid() then
    msg := 'You were added to ';
  elsif tg_op = 'UPDATE' and old.status = 'pending' and new.status = 'active' then
    msg := 'Your request was approved: ';
  elsif tg_op = 'UPDATE' and old.status = 'invited' and new.status = 'active' then
    msg := 'You were added to ';
  end if;
  if msg is not null then
    insert into notifications (user_id, type, message, link)
    select new.user_id, 'membership', msg || name, '/projects/' || id from projects where id = new.project_id;
  end if;
  return null;
end $$;

create or replace function notify_event_invite() returns trigger language plpgsql security definer set search_path = public as $$
declare target uuid;
begin
  if new.kind <> 'user' then return new; end if;
  begin
    target := new.value::uuid;
  exception when invalid_text_representation then
    return new;
  end;
  insert into notifications (user_id, event_id, type, message, link)
  select target, e.id, 'event_invitation', 'You are invited to ' || e.title, '/events/' || e.id
  from events e join profiles p on p.id = target and p.status = 'active'
  where e.id = new.event_id and e.status = 'published';
  return new;
end $$;

create trigger event_invite_notify after insert on event_audiences
  for each row execute function notify_event_invite();
