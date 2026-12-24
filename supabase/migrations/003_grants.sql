-- Give logged-in users access (row security still applies)
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;

-- Keep the restricted parts restricted
revoke all on member_directory from authenticated;
grant select on member_directory to authenticated;
revoke update on profiles, notifications from authenticated;
grant update (full_name, avatar_url, phone, batch) on profiles to authenticated;
grant update (read_at) on notifications to authenticated;
grant execute on function is_active(), is_admin(), is_super(), coordinates(uuid),
  set_role(uuid, app_role), set_account_status(uuid, text) to authenticated;
grant execute on function reminder_recipients(uuid) to service_role;

-- Create any missing profile records
insert into profiles (id, email, full_name)
select id, email, coalesce(raw_user_meta_data->>'full_name', '') from auth.users
on conflict (id) do nothing;
insert into user_roles (user_id) select id from profiles on conflict do nothing;
insert into notification_preferences (user_id) select id from profiles on conflict do nothing;

-- Make yourself Super Admin
update user_roles set role = 'super_admin'
where user_id = (select id from profiles where email = 'you@example.com');