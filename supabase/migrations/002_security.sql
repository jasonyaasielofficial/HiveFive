create function is_active() returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from profiles where id = auth.uid() and status = 'active') $$;
create function is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select is_active() and exists(select 1 from user_roles where user_id = auth.uid() and role in ('admin','super_admin')) $$;
create function is_super() returns boolean language sql stable security definer set search_path = public as
$$ select is_active() and exists(select 1 from user_roles where user_id = auth.uid() and role = 'super_admin') $$;
create function coordinates(p uuid) returns boolean language sql stable security definer set search_path = public as
$$ select is_active() and exists(select 1 from projects where id = p and coordinator_id = auth.uid()) $$;

-- The only way to change roles. Admins may promote members; only a super admin may do more.
create function set_role(target uuid, new_role app_role) returns void language plpgsql security definer set search_path = public as $$
declare old app_role;
begin
  perform pg_advisory_xact_lock(hashtext('set_role'));
  select role into old from user_roles where user_id = target;
  if old is null then raise exception 'Unknown user'; end if;
  if not (is_super() or (is_admin() and old = 'member' and new_role = 'admin')) then
    raise exception 'Not authorised';
  end if;
  if old = 'super_admin' and new_role <> 'super_admin'
     and (select count(*) from user_roles where role = 'super_admin') = 1 then
    raise exception 'Cannot remove the last super admin';
  end if;
  update user_roles set role = new_role, granted_by = auth.uid(), updated_at = now() where user_id = target;
  insert into activity_logs (actor_id, action, entity, entity_id, old_data, new_data)
  values (auth.uid(), 'role_change', 'user_roles', target, to_jsonb(old), to_jsonb(new_role));
end $$;

create function set_account_status(target uuid, new_status text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() or (not is_super() and exists(select 1 from user_roles where user_id = target and role <> 'member')) then
    raise exception 'Not authorised';
  end if;
  if target = auth.uid() then raise exception 'You cannot change your own status'; end if;
  update profiles set status = new_status where id = target;
  insert into activity_logs (actor_id, action, entity, entity_id, new_data)
  values (auth.uid(), 'status_change', 'profiles', target, to_jsonb(new_status));
end $$;

-- Who gets a reminder, worked out at send time so membership changes apply
create function reminder_recipients(e_id uuid) returns setof uuid language sql stable security definer set search_path = public as $$
  select p.id from events e join profiles p on p.status = 'active'
  join notification_preferences n on n.user_id = p.id
  where e.id = e_id and e.status = 'published' and e.date_precision = 'exact'
    and n.email_reminders and not (e.id = any(n.muted_events))
    and (p.id = e.created_by
      or exists(select 1 from project_members m where m.project_id = e.project_id and m.user_id = p.id and m.status = 'active')
      or exists(select 1 from event_registrations r where r.event_id = e.id and r.user_id = p.id and r.status = 'registered')
      or exists(select 1 from event_audiences a where a.event_id = e.id and (a.kind = 'everyone'
          or (a.kind = 'batch' and a.value = p.batch) or (a.kind = 'user' and a.value = p.id::text))))
$$;
revoke execute on function reminder_recipients(uuid) from public, anon, authenticated;

do $$ declare t text; begin
  foreach t in array array['profiles','user_roles','event_categories','projects','project_members','events',
    'event_audiences','event_registrations','event_bookmarks','event_attachments','notification_preferences',
    'notifications','notification_logs','personal_tasks','announcements','activity_logs'] loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;

create policy read on profiles for select to authenticated using (id = auth.uid() or is_admin());
create policy own on profiles for update to authenticated using (id = auth.uid() and is_active());
revoke update on profiles from anon, authenticated;
grant update (full_name, avatar_url, phone, batch) on profiles to authenticated;
-- Names and pictures only, so members can see each other without exposing emails
create view member_directory as select id, full_name, avatar_url from profiles;
revoke all on member_directory from anon, authenticated;
grant select on member_directory to authenticated;

create policy read on user_roles for select to authenticated using (user_id = auth.uid() or is_admin());
create policy read on event_categories for select to authenticated using (true);
create policy read on projects for select to authenticated using (true);
create policy admin on projects for all to authenticated using (is_admin()) with check (is_admin());

create policy read on project_members for select to authenticated
  using (status = 'active' or user_id = auth.uid() or coordinates(project_id) or is_admin());
create policy join_self on project_members for insert to authenticated with check (
  user_id = auth.uid() and is_active() and status =
  (select case join_policy when 'open' then 'active' else 'pending' end from projects where id = project_id));
create policy accept on project_members for update to authenticated
  using (user_id = auth.uid() and status = 'invited') with check (user_id = auth.uid() and status = 'active' and is_active());
create policy leave on project_members for delete to authenticated using (user_id = auth.uid());
create policy manage on project_members for all to authenticated
  using (coordinates(project_id) or is_admin()) with check (coordinates(project_id) or is_admin());

create policy read on events for select to authenticated
  using (status in ('published','cancelled') or created_by = auth.uid() or is_admin());
create policy create_own on events for insert to authenticated with check (
  is_active() and created_by = auth.uid() and import_key is null and status in ('draft','published')
  and (project_id is null or is_admin() or coordinates(project_id) or exists(
    select 1 from project_members m where m.project_id = events.project_id and m.user_id = auth.uid() and m.status = 'active')));
create policy edit_own on events for update to authenticated
  using (created_by = auth.uid() and is_active() and status <> 'archived')
  with check (created_by = auth.uid() and status <> 'archived' and (project_id is null or coordinates(project_id) or exists(
    select 1 from project_members m where m.project_id = events.project_id and m.user_id = auth.uid() and m.status = 'active')));
create policy admin on events for all to authenticated using (is_admin()) with check (is_admin());

create policy read on event_audiences for select to authenticated using (exists(select 1 from events e where e.id = event_id));
create policy write on event_audiences for all to authenticated
  using (is_admin() or (is_active() and exists(select 1 from events e where e.id = event_id and e.created_by = auth.uid())))
  with check (is_admin() or (kind <> 'everyone' and is_active() and exists(select 1 from events e where e.id = event_id and e.created_by = auth.uid())));

create policy read on event_registrations for select to authenticated using (user_id = auth.uid() or is_admin()
  or exists(select 1 from events e where e.id = event_id and e.created_by = auth.uid()));
create policy add on event_registrations for insert to authenticated with check (user_id = auth.uid() and is_active());
create policy change on event_registrations for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and is_active());

create policy own on event_bookmarks for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on personal_tasks for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on notification_preferences for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy read on notifications for select to authenticated using (user_id = auth.uid());
create policy mark on notifications for update to authenticated using (user_id = auth.uid());
revoke update on notifications from anon, authenticated;
grant update (read_at) on notifications to authenticated;
create policy admin_read on notification_logs for select to authenticated using (is_admin());

create policy read on event_attachments for select to authenticated using (exists(select 1 from events e where e.id = event_id));
create policy write on event_attachments for all to authenticated
  using (is_admin() or exists(select 1 from events e where e.id = event_id and e.created_by = auth.uid()))
  with check (is_admin() or (is_active() and exists(select 1 from events e where e.id = event_id and e.created_by = auth.uid())));
create policy read on announcements for select to authenticated using (true);
create policy admin on announcements for all to authenticated using (is_admin()) with check (is_admin());
create policy read on activity_logs for select to authenticated
  using (is_super() or (entity = 'events' and exists(select 1 from events e where e.id = entity_id)));
