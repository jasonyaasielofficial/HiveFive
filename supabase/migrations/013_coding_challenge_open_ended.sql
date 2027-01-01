create or replace function set_coding_problem_status(p_problem_id uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_user_id uuid := auth.uid();
  v_problem challenge_problems%rowtype;
  v_challenge_id uuid;
  v_week_number smallint;
  v_active boolean;
  v_sequential boolean;
  v_old_status text;
  v_old_completed_at timestamptz;
  v_new_completed_at timestamptz;
  v_is_unmark boolean;
  v_was_week_complete boolean;
  v_is_week_complete boolean;
  v_was_challenge_complete boolean;
  v_is_challenge_complete boolean;
  v_streak integer;
begin
  if v_user_id is null or not is_active() then
    raise exception 'An active signed-in account is required';
  end if;
  if p_status is null or p_status not in ('not_started', 'in_progress', 'solved') then
    raise exception 'Invalid problem status';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_user_id::text));

  select * into v_problem
  from challenge_problems cp
  where cp.id = p_problem_id
  for update;
  if not found then
    raise exception 'Problem not found';
  end if;

  select w.challenge_id, w.week_number, c.active, c.sequential_access
    into v_challenge_id, v_week_number, v_active, v_sequential
  from challenge_weeks w
  join coding_challenges c on c.id = w.challenge_id
  where w.id = v_problem.week_id;

  select p.status, p.completed_at
    into v_old_status, v_old_completed_at
  from user_challenge_progress p
  where p.user_id = v_user_id and p.problem_id = p_problem_id
  for update;

  if p_status = 'not_started' then
    if v_old_status is null then
      return;
    end if;
    delete from user_challenge_progress
    where user_id = v_user_id and problem_id = p_problem_id;
    perform recalculate_coding_activity(
      v_user_id,
      (v_old_completed_at at time zone 'Asia/Colombo')::date
    );
    return;
  end if;

  if v_old_status = p_status then
    return;
  end if;
  v_is_unmark := p_status = 'in_progress' and coalesce(v_old_status = 'solved', false);

  if v_problem.archived_at is not null and not v_is_unmark then
    raise exception 'Archived problems cannot be started or solved';
  end if;
  if not v_is_unmark and not v_active then
    raise exception 'The challenge is not active';
  end if;
  if not v_is_unmark and v_sequential and exists (
    select 1
    from challenge_weeks previous_week
    where previous_week.challenge_id = v_challenge_id
      and previous_week.week_number < v_week_number
      and not coding_week_is_complete(v_user_id, previous_week.id)
  ) then
    raise exception 'Complete earlier weeks before starting this problem';
  end if;
  v_was_week_complete := coding_week_is_complete(v_user_id, v_problem.week_id);
  v_was_challenge_complete := coding_challenge_is_complete(v_user_id, v_challenge_id);

  if p_status = 'solved' then
    v_new_completed_at := now();
    insert into user_challenge_progress (user_id, problem_id, status, completed_at)
    values (v_user_id, p_problem_id, 'solved', v_new_completed_at)
    on conflict (user_id, problem_id)
    do update set status = 'solved', completed_at = excluded.completed_at;
  else
    insert into user_challenge_progress (user_id, problem_id, status)
    values (v_user_id, p_problem_id, 'in_progress')
    on conflict (user_id, problem_id)
    do update set status = 'in_progress', completed_at = null;
  end if;

  if v_old_status = 'solved' then
    perform recalculate_coding_activity(
      v_user_id,
      (v_old_completed_at at time zone 'Asia/Colombo')::date
    );
  end if;
  if p_status = 'solved' then
    perform recalculate_coding_activity(
      v_user_id,
      (v_new_completed_at at time zone 'Asia/Colombo')::date
    );
  end if;

  if p_status = 'solved' then
    v_is_week_complete := coding_week_is_complete(v_user_id, v_problem.week_id);
    v_is_challenge_complete := coding_challenge_is_complete(v_user_id, v_challenge_id);

    if not v_was_week_complete and v_is_week_complete then
      perform coding_notify(
        v_user_id,
        'coding:week-completed:' || v_user_id::text || ':' || v_problem.week_id::text,
        'coding_week_completed',
        'Week ' || lpad(v_week_number::text, 2, '0') || ' is complete. Great work!'
      );
    end if;
    if not v_was_challenge_complete and v_is_challenge_complete then
      perform coding_notify(
        v_user_id,
        'coding:challenge-completed:' || v_user_id::text || ':' || v_challenge_id::text,
        'coding_challenge_completed',
        'You completed the Coding Challenge. Congratulations!'
      );
    end if;

    v_streak := coding_user_streak(v_user_id);
    if v_streak >= 7 then
      perform coding_notify(
        v_user_id,
        'coding:streak:' || v_user_id::text || ':7',
        'coding_streak',
        'You reached a 7-day coding streak!'
      );
    end if;
    if v_streak >= 14 then
      perform coding_notify(
        v_user_id,
        'coding:streak:' || v_user_id::text || ':14',
        'coding_streak',
        'You reached a 14-day coding streak!'
      );
    end if;
    if v_streak >= 30 then
      perform coding_notify(
        v_user_id,
        'coding:streak:' || v_user_id::text || ':30',
        'coding_streak',
        'You reached a 30-day coding streak!'
      );
    end if;

    perform award_coding_achievements(v_user_id);
  end if;
end $$;

create or replace function get_my_coding_challenge_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_user_id uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Colombo')::date;
  v_stats jsonb;
begin
  if v_user_id is null or not is_active() then
    raise exception 'An active signed-in account is required';
  end if;

  with challenge as (
    select c.*
    from coding_challenges c
    order by c.created_at
    limit 1
  ),
  problem_totals as (
    select count(*)::integer as total
    from challenge_weeks w
    join challenge_problems cp on cp.week_id = w.id
    join challenge on challenge.id = w.challenge_id
    where cp.archived_at is null
  ),
  solved_totals as (
    select count(*)::integer as total
    from user_challenge_progress p
    join challenge_problems cp on cp.id = p.problem_id
    join challenge_weeks w on w.id = cp.week_id
    join challenge on challenge.id = w.challenge_id
    where p.user_id = v_user_id and p.status = 'solved' and cp.archived_at is null
  ),
  points_total as (
    select coalesce(sum(coding_problem_points(cp.difficulty)), 0)::integer as total
    from user_challenge_progress p
    join challenge_problems cp on cp.id = p.problem_id
    join challenge_weeks w on w.id = cp.week_id
    join challenge on challenge.id = w.challenge_id
    where p.user_id = v_user_id and p.status = 'solved' and cp.archived_at is null
  ),
  weekly as (
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'week_number', w.week_number,
        'title', w.title,
        'topic', w.topic,
        'solved', counts.solved,
        'total', counts.total,
        'completed', counts.total > 0 and counts.solved = counts.total
      ) order by w.week_number
    ), '[]'::jsonb) as items,
    count(*) filter (where counts.total > 0 and counts.solved = counts.total)::integer as completed_weeks,
    min(w.week_number) filter (where counts.total > 0 and counts.solved < counts.total) as current_week
    from challenge_weeks w
    join challenge on challenge.id = w.challenge_id
    cross join lateral (
      select
        count(cp.id) filter (where cp.archived_at is null)::integer as total,
        count(cp.id) filter (where cp.archived_at is null and p.status = 'solved')::integer as solved
      from challenge_problems cp
      left join user_challenge_progress p
        on p.problem_id = cp.id and p.user_id = v_user_id
      where cp.week_id = w.id
    ) counts
  ),
  heatmap as (
    select coalesce(jsonb_agg(
      jsonb_build_object('date', days.day::date, 'solves', coalesce(a.solved_count, 0))
      order by days.day
    ), '[]'::jsonb) as items
    from generate_series(v_today - 364, v_today, interval '1 day') as days(day)
    left join user_coding_activity a
      on a.user_id = v_user_id and a.activity_date = days.day::date
  )
  select jsonb_build_object(
    'challenge', jsonb_build_object(
      'id', c.id,
      'title', c.title,
      'description', c.description,
      'language', c.language,
      'experience', c.experience,
      'active', c.active,
      'sequential_access', c.sequential_access
    ),
    'solved', s.total,
    'remaining', greatest(t.total - s.total, 0),
    'total', t.total,
    'completion_percent', case when t.total = 0 then 0 else round(s.total * 100.0 / t.total, 1) end,
    'current_week', weekly.current_week,
    'current_streak', coding_user_streak(v_user_id),
    'longest_streak', coding_user_streak(v_user_id, true),
    'points', pt.total + weekly.completed_weeks * 25,
    'active_days', (select count(*)::integer from user_coding_activity where user_id = v_user_id),
    'last_activity', (select max(activity_date) from user_coding_activity where user_id = v_user_id),
    'weekly', weekly.items,
    'heatmap', heatmap.items
  )
  into v_stats
  from challenge c
  cross join problem_totals t
  cross join solved_totals s
  cross join points_total pt
  cross join weekly
  cross join heatmap;

  return v_stats;
end $$;

drop function if exists queue_coding_deadline_notifications();

alter table coding_challenges
  drop column if exists starts_on,
  drop column if exists ends_on;
