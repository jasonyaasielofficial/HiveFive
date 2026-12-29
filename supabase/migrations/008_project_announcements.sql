-- Project-specific announcements: nullable project_id targets a specific project's active members
alter table announcements
  add column if not exists project_id uuid references projects on delete cascade;

create index if not exists announcements_project_id_idx on announcements (project_id);

drop policy if exists read on announcements;
create policy read on announcements for select to authenticated
  using (
    project_id is null
    or is_admin()
    or exists (
      select 1 from project_members pm
      where pm.project_id = announcements.project_id
        and pm.user_id = auth.uid()
        and pm.status = 'active'
    )
  );

create or replace function on_announcement_notify() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.project_id is null then
    insert into notifications (user_id, type, message, link)
    select user_id, 'announcement', new.title, '/announcements'
    from notification_preferences
    where announcements;
  else
    insert into notifications (user_id, type, message, link)
    select pm.user_id, 'announcement', new.title, '/projects/' || new.project_id
    from project_members pm
    join notification_preferences np on np.user_id = pm.user_id
    where pm.project_id = new.project_id
      and pm.status = 'active'
      and np.announcements;
  end if;
  return null;
end $$;
