alter table announcements
  add column if not exists coding_week_id uuid references challenge_weeks on delete restrict;

create unique index if not exists announcements_coding_week_uidx
  on announcements (coding_week_id)
  where coding_week_id is not null;

create or replace function coding_challenge_leaderboard(p_period text)
returns table (
  leaderboard_rank bigint,
  display_name text,
  avatar_url text,
  solved_count integer,
  completion_percent numeric,
  points integer,
  current_streak integer,
  is_current_user boolean
)
language plpgsql stable security definer set search_path = public as $$
declare
  v_today date := (now() at time zone 'Asia/Colombo')::date;
begin
  if auth.uid() is null or not is_active() then
    raise exception 'An active signed-in account is required';
  end if;
  if p_period is null or p_period not in ('overall', 'week', 'month') then
    raise exception 'Invalid leaderboard period';
  end if;

  return query
  with challenge as (
    select c.id
    from coding_challenges c
    order by c.created_at
    limit 1
  ),
  active_problems as (
    select cp.id, cp.week_id, cp.difficulty
    from challenge_problems cp
    join challenge_weeks w on w.id = cp.week_id
    join challenge on challenge.id = w.challenge_id
    where cp.archived_at is null
  ),
  total as (
    select count(*)::integer as problem_count from active_problems
  ),
  solves as (
    select p.user_id, cp.id as problem_id, cp.week_id, cp.difficulty,
      (p.completed_at at time zone 'Asia/Colombo')::date as solved_on
    from user_challenge_progress p
    join active_problems cp on cp.id = p.problem_id
    where p.status = 'solved'
  ),
  bounds as (
    select v_today as today,
      v_today - (extract(isodow from v_today)::integer - 1) as week_start,
      date_trunc('month', v_today)::date as month_start
  ),
  scoped_solves as (
    select s.*
    from solves s
    cross join bounds b
    where p_period = 'overall'
      or (p_period = 'week' and s.solved_on >= b.week_start and s.solved_on <= b.today)
      or (p_period = 'month' and s.solved_on >= b.month_start and s.solved_on <= b.today)
  ),
  period_totals as (
    select s.user_id, count(*)::integer as solved_count,
      coalesce(sum(coding_problem_points(s.difficulty)), 0)::integer as problem_points
    from scoped_solves s
    group by s.user_id
  ),
  completed_weeks as (
    select s.user_id, s.week_id, max(s.solved_on) as completed_on
    from solves s
    group by s.user_id, s.week_id
    having count(*) = (
      select count(*) from active_problems ap where ap.week_id = s.week_id
    ) and count(*) > 0
  ),
  week_bonuses as (
    select cw.user_id,
      count(*) filter (
        where p_period = 'overall'
          or (p_period = 'week' and cw.completed_on >= b.week_start and cw.completed_on <= b.today)
          or (p_period = 'month' and cw.completed_on >= b.month_start and cw.completed_on <= b.today)
      )::integer * 25 as points
    from completed_weeks cw
    cross join bounds b
    group by cw.user_id
  ),
  participants as (
    select distinct s.user_id from solves s
  ),
  ranked as (
    select
      dense_rank() over (
        order by coalesce(pt.problem_points, 0) + coalesce(wb.points, 0) desc,
          coalesce(pt.solved_count, 0) desc
      ) as leaderboard_rank,
      profile.full_name as display_name,
      profile.avatar_url,
      coalesce(pt.solved_count, 0)::integer as solved_count,
      case when total.problem_count = 0 then 0::numeric
        else round(coalesce(overall.solved_count, 0) * 100.0 / total.problem_count, 1)
      end as completion_percent,
      (coalesce(pt.problem_points, 0) + coalesce(wb.points, 0))::integer as points,
      coding_user_streak(profile.id) as current_streak,
      profile.id = auth.uid() as is_current_user
    from participants participant
    join profiles profile on profile.id = participant.user_id and profile.status = 'active'
    cross join total
    left join period_totals pt on pt.user_id = profile.id
    left join week_bonuses wb on wb.user_id = profile.id
    left join lateral (
      select count(*)::integer as solved_count
      from solves s where s.user_id = profile.id
    ) overall on true
  )
  select
    ranked.leaderboard_rank,
    ranked.display_name,
    ranked.avatar_url,
    ranked.solved_count,
    ranked.completion_percent,
    ranked.points,
    ranked.current_streak,
    ranked.is_current_user
  from ranked
  order by ranked.leaderboard_rank, ranked.display_name;
end $$;

create or replace function get_coding_challenge_admin_progress()
returns table (
  user_id uuid,
  full_name text,
  avatar_url text,
  solved_count integer,
  total_count integer,
  completion_percent numeric,
  points integer,
  current_streak integer,
  longest_streak integer,
  weekly_progress jsonb,
  problem_progress jsonb
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then
    raise exception 'Not authorised';
  end if;

  return query
  with challenge as (
    select c.id
    from coding_challenges c
    order by c.created_at
    limit 1
  ),
  active_problems as (
    select cp.id, cp.week_id, cp.name, cp.difficulty, cp.archived_at,
      w.week_number, w.title as week_title
    from challenge_problems cp
    join challenge_weeks w on w.id = cp.week_id
    join challenge on challenge.id = w.challenge_id
  ),
  participants as (
    select distinct p.user_id
    from user_challenge_progress p
    join active_problems cp on cp.id = p.problem_id
  ),
  totals as (
    select count(*) filter (where archived_at is null)::integer as total_count
    from active_problems
  ),
  solved as (
    select p.user_id, cp.id as problem_id, cp.week_id, cp.difficulty
    from user_challenge_progress p
    join active_problems cp on cp.id = p.problem_id
    where p.status = 'solved' and cp.archived_at is null
  ),
  user_totals as (
    select participant.user_id,
      count(s.problem_id)::integer as solved_count,
      coalesce(sum(coding_problem_points(s.difficulty)), 0)::integer as problem_points
    from participants participant
    left join solved s on s.user_id = participant.user_id
    group by participant.user_id
  ),
  completed_weeks as (
    select s.user_id, s.week_id
    from solved s
    group by s.user_id, s.week_id
    having count(*) = (
      select count(*) from active_problems cp
      where cp.week_id = s.week_id and cp.archived_at is null
    ) and count(*) > 0
  ),
  weekly_bonuses as (
    select cw.user_id, count(*)::integer * 25 as points
    from completed_weeks cw
    group by cw.user_id
  )
  select
    participant.user_id,
    profile.full_name,
    profile.avatar_url,
    coalesce(user_total.solved_count, 0)::integer,
    totals.total_count,
    case when totals.total_count = 0 then 0::numeric
      else round(coalesce(user_total.solved_count, 0) * 100.0 / totals.total_count, 1)
    end,
    (coalesce(user_total.problem_points, 0) + coalesce(weekly_bonus.points, 0))::integer,
    coding_user_streak(participant.user_id),
    coding_user_streak(participant.user_id, true),
    (
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'week_number', w.week_number,
          'title', w.title,
          'solved', counts.solved,
          'total', counts.total,
          'completed', counts.total > 0 and counts.solved = counts.total
        ) order by w.week_number
      ), '[]'::jsonb)
      from challenge_weeks w
      join challenge on challenge.id = w.challenge_id
      cross join lateral (
        select
          count(cp.id) filter (where cp.archived_at is null)::integer as total,
          count(cp.id) filter (where cp.archived_at is null and p.status = 'solved')::integer as solved
        from challenge_problems cp
        left join user_challenge_progress p
          on p.problem_id = cp.id and p.user_id = participant.user_id
        where cp.week_id = w.id
      ) counts
    ),
    (
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'problem_id', cp.id,
          'name', cp.name,
          'week_number', cp.week_number,
          'week_title', cp.week_title,
          'status', p.status,
          'completed_at', p.completed_at,
          'archived', cp.archived_at is not null
        ) order by cp.week_number, cp.id
      ), '[]'::jsonb)
      from user_challenge_progress p
      join active_problems cp on cp.id = p.problem_id
      where p.user_id = participant.user_id
    )
  from participants participant
  join profiles profile on profile.id = participant.user_id and profile.status = 'active'
  cross join totals
  left join user_totals user_total on user_total.user_id = participant.user_id
  left join weekly_bonuses weekly_bonus on weekly_bonus.user_id = participant.user_id
  order by coalesce(user_total.solved_count, 0) desc, profile.full_name;
end $$;

create or replace function update_coding_problem(
  p_problem_id uuid,
  p_week_id uuid,
  p_name text,
  p_topic text,
  p_description text,
  p_difficulty text,
  p_leetcode_url text,
  p_archived boolean
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_problem challenge_problems%rowtype;
  v_target_week challenge_weeks%rowtype;
  v_next_sort_order smallint;
  v_old_week_number smallint;
  v_challenge_id uuid;
  v_participant_id uuid;
  v_url text := nullif(trim(p_leetcode_url), '');
begin
  if not is_admin() then
    raise exception 'Not authorised';
  end if;
  if p_name is null or length(trim(p_name)) = 0 or length(trim(p_name)) > 200 then
    raise exception 'Problem name must be between 1 and 200 characters';
  end if;
  if p_topic is null or length(trim(p_topic)) = 0 or length(trim(p_topic)) > 120 then
    raise exception 'Topic must be between 1 and 120 characters';
  end if;
  if p_difficulty is not null and p_difficulty not in ('Easy', 'Medium', 'Hard') then
    raise exception 'Invalid difficulty';
  end if;
  if v_url is not null and v_url !~ '^https://leetcode\.com/problems/[a-z0-9-]+(/description/?)?(\?.*)?$' then
    raise exception 'Enter a valid LeetCode problem URL';
  end if;

  select * into v_problem
  from challenge_problems
  where id = p_problem_id
  for update;
  if not found then
    raise exception 'Problem not found';
  end if;

  select * into v_target_week
  from challenge_weeks
  where id = p_week_id
  for update;
  if not found then
    raise exception 'Target week not found';
  end if;
  select challenge_id, week_number
    into v_challenge_id, v_old_week_number
  from challenge_weeks
  where id = v_problem.week_id;
  if v_target_week.challenge_id is distinct from v_challenge_id then
    raise exception 'Problems can only move within the same challenge';
  end if;

  if v_problem.week_id is distinct from p_week_id then
    select (coalesce(max(sort_order), 0) + 1)::smallint into v_next_sort_order
    from challenge_problems
    where week_id = p_week_id;
  else
    v_next_sort_order := v_problem.sort_order;
  end if;

  update challenge_problems
  set week_id = p_week_id,
    sort_order = v_next_sort_order,
    name = trim(p_name),
    topic = trim(p_topic),
    description = nullif(trim(p_description), ''),
    difficulty = p_difficulty,
    leetcode_url = v_url,
    archived_at = case
      when p_archived then coalesce(v_problem.archived_at, now())
      else null
    end
  where id = p_problem_id;

  for v_participant_id in
    select distinct p.user_id
    from user_challenge_progress p
    join challenge_problems cp on cp.id = p.problem_id
    where cp.week_id in (v_problem.week_id, p_week_id)
  loop
    if coding_week_is_complete(v_participant_id, v_problem.week_id) then
      perform coding_notify(
        v_participant_id,
        'coding:week-completed:' || v_participant_id::text || ':' || v_problem.week_id::text,
        'coding_week_completed',
        'Week ' || lpad(v_old_week_number::text, 2, '0') || ' is complete. Great work!'
      );
    end if;
    if p_week_id is distinct from v_problem.week_id
      and coding_week_is_complete(v_participant_id, p_week_id) then
      perform coding_notify(
        v_participant_id,
        'coding:week-completed:' || v_participant_id::text || ':' || p_week_id::text,
        'coding_week_completed',
        'Week ' || lpad(v_target_week.week_number::text, 2, '0') || ' is complete. Great work!'
      );
    end if;
    if coding_challenge_is_complete(v_participant_id, v_challenge_id) then
      perform coding_notify(
        v_participant_id,
        'coding:challenge-completed:' || v_participant_id::text || ':' || v_challenge_id::text,
        'coding_challenge_completed',
        'You completed the Coding Challenge. Congratulations!'
      );
    end if;
    perform award_coding_achievements(v_participant_id);
  end loop;
end $$;

create or replace function post_coding_week_announcement(
  p_week_id uuid,
  p_title text,
  p_body text
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_week challenge_weeks%rowtype;
  v_announcement_id uuid;
begin
  if not is_admin() then
    raise exception 'Not authorised';
  end if;
  if p_title is null or length(trim(p_title)) = 0 or length(trim(p_title)) > 200 then
    raise exception 'Announcement title must be between 1 and 200 characters';
  end if;
  if p_body is null or length(trim(p_body)) = 0 or length(trim(p_body)) > 10000 then
    raise exception 'Announcement text must be between 1 and 10000 characters';
  end if;

  select * into v_week from challenge_weeks where id = p_week_id;
  if not found then
    raise exception 'Week not found';
  end if;

  insert into announcements (title, body, author_id, coding_week_id)
  values (trim(p_title), trim(p_body), auth.uid(), p_week_id)
  on conflict (coding_week_id) where coding_week_id is not null do nothing
  returning id into v_announcement_id;

  if v_announcement_id is null then
    select id into v_announcement_id
    from announcements
    where coding_week_id = p_week_id;
  end if;

  perform announce_coding_week(p_week_id);
  return v_announcement_id;
end $$;

revoke all on function coding_challenge_leaderboard(text),
  get_coding_challenge_admin_progress(),
  update_coding_problem(uuid, uuid, text, text, text, text, text, boolean),
  post_coding_week_announcement(uuid, text, text)
  from public, anon, authenticated;
grant execute on function coding_challenge_leaderboard(text),
  get_coding_challenge_admin_progress(),
  update_coding_problem(uuid, uuid, text, text, text, text, text, boolean),
  post_coding_week_announcement(uuid, text, text)
  to authenticated;
