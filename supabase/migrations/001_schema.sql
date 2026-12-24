-- HiveFive schema. Dates and times are Asia/Colombo local values.
create type app_role as enum ('member','admin','super_admin');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null default '',
  email text not null,
  avatar_url text, phone text, batch text,
  status text not null default 'active' check (status in ('active','suspended')),
  created_at timestamptz not null default now()
);
create table user_roles (
  user_id uuid primary key references profiles on delete cascade,
  role app_role not null default 'member',
  granted_by uuid references profiles on delete set null,
  updated_at timestamptz not null default now()
);
create table event_categories (
  id smallint generated always as identity primary key,
  name text unique not null, color text not null
);
create table projects (
  id uuid primary key default gen_random_uuid(),
  name text unique not null, description text, category text,
  coordinator_id uuid references profiles on delete set null,
  join_policy text not null default 'open' check (join_policy in ('open','approval')),
  start_date date, end_date date,
  created_at timestamptz not null default now()
);
create table project_members (
  project_id uuid references projects on delete cascade,
  user_id uuid references profiles on delete cascade,
  status text not null check (status in ('pending','invited','active')),
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);
create table events (
  id uuid primary key default gen_random_uuid(),
  import_key text unique,
  title text not null check (length(title) between 1 and 200),
  description text,
  category_id smallint not null references event_categories,
  project_id uuid references projects on delete set null,
  date_precision text not null default 'exact' check (date_precision in ('exact','approximate')),
  date_label text, approx_month date,
  start_date date, end_date date, start_time time, end_time time,
  venue text, organizer text,
  registration_url text check (registration_url ~ '^https?://'),
  reference_url text check (reference_url ~ '^https?://'),
  banner_url text,
  deadline_type text,
  requires_registration boolean not null default false,
  registration_limit int check (registration_limit > 0),
  status text not null default 'published' check (status in ('draft','published','cancelled','archived')),
  created_by uuid references profiles on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date),
  check ((date_precision = 'exact' and start_date is not null) or
         (date_precision = 'approximate' and start_date is null and date_label is not null))
);
create index on events (start_date);
create index on events (end_date);
create index on events (project_id);
create table event_audiences (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events on delete cascade,
  kind text not null check (kind in ('everyone','batch','user')),
  value text not null default '',
  unique (event_id, kind, value)
);
create table event_registrations (
  event_id uuid references events on delete cascade,
  user_id uuid references profiles on delete cascade,
  status text not null default 'registered' check (status in ('registered','cancelled')),
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
create table event_bookmarks (
  event_id uuid references events on delete cascade,
  user_id uuid references profiles on delete cascade,
  primary key (event_id, user_id)
);
create table event_attachments (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events on delete cascade,
  file_path text not null, file_name text not null,
  created_at timestamptz not null default now()
);
create table notification_preferences (
  user_id uuid primary key references profiles on delete cascade,
  email_reminders boolean not null default true,
  reminder_days int[] not null default '{2,1}' check (reminder_days <@ array[0,1,2]),
  project_updates boolean not null default true,
  announcements boolean not null default true,
  muted_events uuid[] not null default '{}'
);
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  event_id uuid references events on delete cascade,
  type text not null, message text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on notifications (user_id, created_at desc);
create table notification_logs (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  notification_type text not null,
  scheduled_date date not null,
  sent_at timestamptz,
  delivery_status text not null default 'pending' check (delivery_status in ('pending','sending','sent','failed')),
  attempts int not null default 0,
  error_message text,
  unique (event_id, user_id, notification_type, scheduled_date)
);
create table personal_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references profiles on delete cascade,
  title text not null, due_at timestamptz,
  done boolean not null default false
);
create table announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null, body text not null,
  author_id uuid references profiles on delete set null,
  created_at timestamptz not null default now()
);
create table activity_logs (
  id bigint generated always as identity primary key,
  actor_id uuid, action text not null, entity text not null, entity_id uuid,
  old_data jsonb, new_data jsonb,
  created_at timestamptz not null default now()
);

-- New users always start as members
create function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name',''));
  insert into user_roles (user_id) values (new.id);
  insert into notification_preferences (user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

create function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger events_touch before update on events for each row execute function touch_updated_at();

-- Change history
create function log_event_change() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into activity_logs (actor_id, action, entity, entity_id, old_data, new_data)
  values (auth.uid(), lower(tg_op), 'events', coalesce(new.id, old.id), to_jsonb(old), to_jsonb(new));
  return null;
end $$;
create trigger events_log after insert or update or delete on events
  for each row execute function log_event_change();

-- Registration limit, safe under concurrent sign-ups
create function check_registration() returns trigger language plpgsql security definer set search_path = public as $$
declare e events;
begin
  if new.status <> 'registered' then return new; end if;
  select * into e from events where id = new.event_id for update;
  if not e.requires_registration or e.status <> 'published' then
    raise exception 'Registration is not open for this event';
  end if;
  if e.registration_limit is not null and (select count(*) from event_registrations
      where event_id = e.id and status = 'registered' and user_id <> new.user_id) >= e.registration_limit then
    raise exception 'This event is full';
  end if;
  return new;
end $$;
create trigger registration_guard before insert or update on event_registrations
  for each row execute function check_registration();
