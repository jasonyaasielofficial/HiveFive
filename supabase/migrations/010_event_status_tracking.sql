alter table events
  add column if not exists event_status text not null default 'upcoming'
    check (event_status in ('upcoming', 'ongoing', 'submitted', 'completed', 'cancelled', 'postponed')),
  add column if not exists status_updated_at timestamptz,
  add column if not exists status_updated_by uuid references profiles on delete set null,
  add column if not exists status_remarks text,
  add column if not exists submitted_at date,
  add column if not exists submission_reference text,
  add column if not exists submission_note text,
  add column if not exists submission_remarks text,
  add column if not exists completed_at date,
  add column if not exists completion_remarks text,
  add column if not exists outcome text,
  add column if not exists evidence_url text check (evidence_url is null or evidence_url ~ '^https?://');

update events
set event_status = 'cancelled'
where status = 'cancelled' and event_status = 'upcoming' and status_updated_at is null;

create table if not exists event_status_history (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events on delete cascade,
  previous_status text check (previous_status is null or previous_status in
    ('upcoming', 'ongoing', 'submitted', 'completed', 'cancelled', 'postponed')),
  new_status text not null check (new_status in
    ('upcoming', 'ongoing', 'submitted', 'completed', 'cancelled', 'postponed')),
  changed_by uuid references profiles on delete set null,
  changed_at timestamptz not null default now(),
  remarks text
);
create index if not exists event_status_history_event_changed_at_idx
  on event_status_history (event_id, changed_at desc);
alter table event_status_history enable row level security;
grant select on event_status_history to authenticated;
drop policy if exists read_event_status_history on event_status_history;
create policy read_event_status_history on event_status_history for select to authenticated
  using (is_active() and exists (
    select 1 from events e
    where e.id = event_id
      and (e.status in ('published', 'cancelled') or e.created_by = auth.uid() or is_admin())
  ));

alter table notifications
  add column if not exists event_status_history_id uuid references event_status_history on delete cascade;
create unique index if not exists notifications_event_status_history_user_idx
  on notifications (event_status_history_id, user_id)
  where event_status_history_id is not null;

create or replace function protect_event_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.event_status <> 'upcoming'
      or new.status_updated_at is not null
      or new.status_updated_by is not null
      or new.status_remarks is not null
      or new.submitted_at is not null
      or new.submission_reference is not null
      or new.submission_note is not null
      or new.submission_remarks is not null
      or new.completed_at is not null
      or new.completion_remarks is not null
      or new.outcome is not null
      or new.evidence_url is not null then
      raise exception 'New events must start with upcoming status';
    end if;
    return new;
  end if;

  if not is_admin() and (
    new.event_status is distinct from old.event_status
    or new.status_updated_at is distinct from old.status_updated_at
    or new.status_updated_by is distinct from old.status_updated_by
    or new.status_remarks is distinct from old.status_remarks
    or new.submitted_at is distinct from old.submitted_at
    or new.submission_reference is distinct from old.submission_reference
    or new.submission_note is distinct from old.submission_note
    or new.submission_remarks is distinct from old.submission_remarks
    or new.completed_at is distinct from old.completed_at
    or new.completion_remarks is distinct from old.completion_remarks
    or new.outcome is distinct from old.outcome
    or new.evidence_url is distinct from old.evidence_url
  ) then
    raise exception 'Only administrators can change official event status';
  end if;

  if new.event_status is distinct from old.event_status then
    new.status_updated_at := now();
    new.status_updated_by := auth.uid();
  end if;
  return new;
end $$;
drop trigger if exists events_protect_status on events;
create trigger events_protect_status
  before insert or update on events for each row execute function protect_event_status();

create or replace function record_event_status_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.event_status is distinct from old.event_status then
    insert into event_status_history (event_id, previous_status, new_status, changed_by, remarks)
    values (new.id, old.event_status, new.event_status, auth.uid(), new.status_remarks);
  end if;
  return null;
end $$;
drop trigger if exists events_status_history on events;
create trigger events_status_history
  after update on events for each row execute function record_event_status_change();

create or replace function on_event_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  kind text;
  msg text;
begin
  if tg_op = 'INSERT' then
    if new.status = 'published' and new.project_id is not null and new.import_key is null then
      kind := 'new_event';
      msg := 'New project event: ';
    end if;
  elsif new.status = 'cancelled' and old.status <> 'cancelled'
      and new.event_status is not distinct from old.event_status then
    kind := 'cancelled';
    msg := 'Cancelled: ';
  elsif new.status = 'published'
      and new.event_status is not distinct from old.event_status
      and (new.start_date, new.end_date, new.start_time, new.end_time)
        is distinct from (old.start_date, old.end_date, old.start_time, old.end_time) then
    kind := 'date_change';
    msg := 'Date or time changed: ';
  end if;

  if kind is not null then
    insert into notifications (user_id, event_id, type, message, link)
    select a, new.id, kind, msg || new.title, '/events/' || new.id
    from audience(new.id) a
    join notification_preferences n on n.user_id = a
    where a is distinct from auth.uid()
      and not (new.id = any(n.muted_events))
      and (kind <> 'new_event' or n.project_updates);
  end if;
  return null;
end $$;

create or replace function notify_event_status_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  event_title text;
  status_label text;
begin
  select title into event_title from events where id = new.event_id;
  status_label := initcap(new.new_status);

  insert into notifications (user_id, event_id, type, message, link, event_status_history_id)
  select a, new.event_id, 'event_status',
    event_title || ' has been marked as ' || status_label || '.',
    '/events/' || new.event_id, new.id
  from audience(new.event_id) a
  on conflict (event_status_history_id, user_id)
    where event_status_history_id is not null
    do nothing;
  return null;
end $$;
drop trigger if exists event_status_history_notify on event_status_history;
create trigger event_status_history_notify
  after insert on event_status_history for each row execute function notify_event_status_change();

create or replace function reminder_recipients(e_id uuid) returns setof uuid
language sql stable security definer set search_path = public as $$
  select a from audience(e_id) a
  join notification_preferences n on n.user_id = a
  join events e on e.id = e_id
  where e.status = 'published' and e.date_precision = 'exact'
    and e.event_status not in ('cancelled', 'completed')
    and n.email_reminders and not (e.id = any(n.muted_events))
$$;

create or replace view due_events as
  select
    e.id,
    e.import_key,
    e.title,
    e.description,
    e.category_id,
    e.project_id,
    e.date_precision,
    e.date_label,
    e.approx_month,
    e.start_date,
    e.end_date,
    e.start_time,
    e.end_time,
    e.venue,
    e.organizer,
    e.registration_url,
    e.reference_url,
    e.banner_url,
    e.deadline_type,
    e.requires_registration,
    e.registration_limit,
    e.status,
    e.created_by,
    e.created_at,
    e.updated_at,
    coalesce(case when e.deadline_type is not null then e.end_date end, e.start_date)
      - (now() at time zone 'Asia/Colombo')::date as days_left
  from events e
  where e.status = 'published'
    and e.date_precision = 'exact'
    and e.event_status not in ('cancelled', 'completed');
revoke all on due_events from anon, authenticated;

create or replace function check_registration() returns trigger
language plpgsql security definer set search_path = public as $$
declare e events;
begin
  if new.status <> 'registered' then return new; end if;
  select * into e from events where id = new.event_id for update;
  if not found then raise exception 'Event not found'; end if;
  if e.status <> 'published' or e.event_status in ('cancelled', 'completed')
      or (not e.requires_registration and not is_admin()) then
    raise exception 'Registration is not open for this event';
  end if;
  if e.registration_limit is not null and (select count(*) from event_registrations
      where event_id = e.id and status = 'registered' and user_id <> new.user_id) >= e.registration_limit then
    raise exception 'This event is full';
  end if;
  return new;
end $$;
