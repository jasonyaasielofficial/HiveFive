alter table notifications add column if not exists link text;
alter table notification_logs add column if not exists claimed_at timestamptz;

create or replace function audience(e_id uuid) returns setof uuid language sql stable security definer set search_path = public as $$
  select p.id from events e join profiles p on p.status = 'active' where e.id = e_id and (p.id = e.created_by
    or exists(select 1 from project_members m where m.project_id = e.project_id and m.user_id = p.id and m.status = 'active')
    or exists(select 1 from event_registrations r where r.event_id = e.id and r.user_id = p.id and r.status = 'registered')
    or exists(select 1 from event_audiences a where a.event_id = e.id and (a.kind = 'everyone'
      or (a.kind = 'batch' and a.value = p.batch) or (a.kind = 'user' and a.value = p.id::text))))
$$;
create or replace function reminder_recipients(e_id uuid) returns setof uuid language sql stable security definer set search_path = public as $$
  select a from audience(e_id) a join notification_preferences n on n.user_id = a join events e on e.id = e_id
  where e.status = 'published' and e.date_precision = 'exact' and n.email_reminders and not (e.id = any(n.muted_events))
$$;

create or replace function on_event_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare kind text; msg text;
begin
  if tg_op = 'INSERT' then
    if new.status = 'published' and new.project_id is not null and new.import_key is null then kind := 'new_event'; msg := 'New project event: '; end if;
  elsif new.status = 'cancelled' and old.status <> 'cancelled' then kind := 'cancelled'; msg := 'Cancelled: ';
  elsif new.status = 'published' and (new.start_date, new.end_date, new.start_time, new.end_time)
      is distinct from (old.start_date, old.end_date, old.start_time, old.end_time) then kind := 'date_change'; msg := 'Date or time changed: ';
  end if;
  if kind is not null then
    insert into notifications (user_id, event_id, type, message, link)
    select a, new.id, kind, msg || new.title, '/events/' || new.id from audience(new.id) a
    join notification_preferences n on n.user_id = a
    where a is distinct from auth.uid() and not (new.id = any(n.muted_events)) and (kind <> 'new_event' or n.project_updates);
  end if;
  return null;
end $$;
create trigger events_notify after insert or update on events for each row execute function on_event_notify();

create or replace function on_member_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare msg text;
begin
  if new.status = 'invited' then msg := 'You’re invited to join ';
  elsif tg_op = 'UPDATE' and old.status = 'pending' and new.status = 'active' then msg := 'Your request was approved: ';
  end if;
  if msg is not null then
    insert into notifications (user_id, type, message, link)
    select new.user_id, 'membership', msg || name, '/projects/' || id from projects where id = new.project_id;
  end if;
  return null;
end $$;
create trigger members_notify after insert or update on project_members for each row execute function on_member_notify();

create or replace function on_registration_notify() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'registered' and (tg_op = 'INSERT' or old.status <> 'registered') then
    insert into notifications (user_id, event_id, type, message, link)
    select new.user_id, id, 'registration', 'Registration confirmed: ' || title, '/events/' || id from events where id = new.event_id;
  end if;
  return null;
end $$;
create trigger registration_notify after insert or update on event_registrations for each row execute function on_registration_notify();

create or replace function on_announcement_notify() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into notifications (user_id, type, message)
  select user_id, 'announcement', new.title from notification_preferences where announcements;
  return null;
end $$;
create trigger announcements_notify after insert on announcements for each row execute function on_announcement_notify();

create or replace view due_events as
  select e.*, coalesce(case when deadline_type is not null then end_date end, start_date) - (now() at time zone 'Asia/Colombo')::date as days_left
  from events e where status = 'published' and date_precision = 'exact';
revoke all on due_events from anon, authenticated;

-- Safe to run repeatedly: the unique key stops duplicates and row locks stop double sending
create or replace function queue_reminders() returns table (log_id uuid, email text, event_id uuid, title text, description text,
  due date, at time, days_left int, project text, venue text)
language sql security definer set search_path = public as $$
  insert into notifications (user_id, event_id, type, message, link)
  select a, e.id, 'deadline_' || e.days_left, 'Coming up ' || case e.days_left when 0 then 'today: ' when 1 then 'tomorrow: ' else 'in 2 days: ' end || e.title, '/events/' || e.id
  from due_events e cross join lateral audience(e.id) a
  where e.days_left between 0 and 2 and not exists(select 1 from notifications n where n.user_id = a and n.event_id = e.id and n.type = 'deadline_' || e.days_left);

  insert into notification_logs (event_id, user_id, notification_type, scheduled_date)
  select e.id, r, 'reminder_' || e.days_left, (now() at time zone 'Asia/Colombo')::date
  from due_events e cross join lateral reminder_recipients(e.id) r
  join notification_preferences p on p.user_id = r
  where e.days_left = any(p.reminder_days)
  on conflict do nothing;

  with picked as (
    select l.id from notification_logs l join due_events e on e.id = l.event_id
    where e.days_left >= 0 and l.scheduled_date >= (now() at time zone 'Asia/Colombo')::date - 1 and l.attempts < 3
      and (l.delivery_status in ('pending','failed') or (l.delivery_status = 'sending' and l.claimed_at < now() - interval '15 minutes'))
      and l.user_id in (select reminder_recipients(l.event_id))
    order by e.days_left limit 90 for update of l skip locked
  ), claimed as (
    update notification_logs set delivery_status = 'sending', attempts = attempts + 1, claimed_at = now()
    where id in (select id from picked) returning *
  )
  select c.id, p.email, e.id, e.title, e.description,
    coalesce(case when e.deadline_type is not null then e.end_date end, e.start_date),
    case when e.deadline_type is not null then coalesce(e.end_time, e.start_time) else e.start_time end,
    e.days_left, j.name, e.venue
  from claimed c join profiles p on p.id = c.user_id join due_events e on e.id = c.event_id left join projects j on j.id = e.project_id
$$;

revoke execute on function audience(uuid), reminder_recipients(uuid), queue_reminders() from public, anon, authenticated;
grant execute on function queue_reminders() to service_role;
