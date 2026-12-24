-- Totals only, so popularity and free places don't reveal who registered
create or replace function registration_counts() returns table (event_id uuid, n bigint)
language sql stable security definer set search_path = public as
$$ select event_id, count(*) from event_registrations where status = 'registered' and is_active() group by event_id $$;
revoke execute on function registration_counts() from public, anon;
grant execute on function registration_counts() to authenticated;
