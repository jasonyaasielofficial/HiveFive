create or replace function retry_log(l_id uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Not authorised'; end if;
  update notification_logs set delivery_status = 'pending', attempts = 0, scheduled_date = scheduled_date where id = l_id and delivery_status = 'failed';
end $$;
revoke execute on function retry_log(uuid) from public, anon;
grant execute on function retry_log(uuid) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
 ('avatars','avatars',true,2097152,array['image/png','image/jpeg','image/webp']),
 ('attachments','attachments',false,4194304,array['application/pdf','image/png','image/jpeg','text/plain',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.presentationml.presentation'])
on conflict (id) do nothing;
create policy avatar_add on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text and public.is_active());
create policy file_add on storage.objects for insert to authenticated
  with check (bucket_id = 'attachments' and public.is_active() and exists(select 1 from public.events e
    where e.id::text = (storage.foldername(objects.name))[1] and (e.created_by = auth.uid() or public.is_admin())));
create policy file_read on storage.objects for select to authenticated
  using (bucket_id = 'attachments' and exists(select 1 from public.events e where e.id::text = (storage.foldername(objects.name))[1]));
