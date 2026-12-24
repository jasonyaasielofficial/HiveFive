-- An invited user may only change the status, not move the invite to another project
revoke update on project_members from anon, authenticated;
grant update (status) on project_members to authenticated;
-- Suspended accounts lose access to data, not just to the screens
do $$ declare t text; begin
  foreach t in array array['event_categories','projects','project_members','events','event_audiences','event_registrations',
    'event_bookmarks','event_attachments','notification_preferences','notifications','personal_tasks','announcements','activity_logs'] loop
    execute format('create policy active_only on %I as restrictive for all to authenticated using (public.is_active())', t);
  end loop;
end $$;
create or replace view member_directory as select id, full_name, avatar_url from profiles where is_active();
