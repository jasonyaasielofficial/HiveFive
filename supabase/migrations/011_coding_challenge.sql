alter table notifications
  add column if not exists challenge_dedupe_key text;

create unique index if not exists notifications_challenge_dedupe_key_uidx
  on notifications (challenge_dedupe_key)
  where challenge_dedupe_key is not null;

create table if not exists coding_challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  language text not null default 'Python 3',
  experience text not null default 'Absolute beginners',
  starts_on date check (starts_on is null or extract(isodow from starts_on) = 1),
  ends_on date,
  active boolean not null default false,
  sequential_access boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on is null or starts_on is null or ends_on >= starts_on),
  check (not active or (starts_on is not null and ends_on is not null))
);

create unique index if not exists coding_challenges_singleton_uidx
  on coding_challenges ((true));

create table if not exists challenge_weeks (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references coding_challenges on delete restrict,
  week_number smallint not null check (week_number between 1 and 12),
  title text not null,
  topic text not null,
  description text,
  announced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (challenge_id, week_number)
);

create table if not exists challenge_problems (
  id uuid primary key default gen_random_uuid(),
  week_id uuid not null references challenge_weeks on delete restrict,
  sort_order smallint not null check (sort_order > 0),
  seed_key text unique,
  name text not null,
  topic text not null,
  description text,
  difficulty text check (difficulty is null or difficulty in ('Easy', 'Medium', 'Hard')),
  leetcode_url text check (
    leetcode_url is null or leetcode_url ~ '^https://leetcode\.com/problems/[a-z0-9-]+(/description/?)?(\?.*)?$'
  ),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (week_id, sort_order)
);

create table if not exists user_challenge_progress (
  user_id uuid not null references profiles on delete cascade,
  problem_id uuid not null references challenge_problems on delete restrict,
  status text not null check (status in ('in_progress', 'solved')),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  primary key (user_id, problem_id),
  check ((status = 'solved' and completed_at is not null) or
         (status = 'in_progress' and completed_at is null))
);
create index if not exists user_challenge_progress_problem_status_idx
  on user_challenge_progress (problem_id, status);
create index if not exists user_challenge_progress_user_completed_idx
  on user_challenge_progress (user_id, completed_at desc)
  where status = 'solved';

create table if not exists user_problem_notes (
  user_id uuid not null references profiles on delete cascade,
  problem_id uuid not null references challenge_problems on delete restrict,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, problem_id)
);

create table if not exists user_achievements (
  user_id uuid not null references profiles on delete cascade,
  achievement_key text not null check (achievement_key in (
    'first_step',
    'getting_started',
    'problem_solver',
    'halfway_there',
    'consistent_coder',
    'weekly_champion',
    'challenge_master',
    'algorithm_explorer'
  )),
  earned_at timestamptz not null default now(),
  primary key (user_id, achievement_key)
);

create table if not exists user_coding_activity (
  user_id uuid not null references profiles on delete cascade,
  activity_date date not null,
  solved_count integer not null check (solved_count > 0),
  primary key (user_id, activity_date)
);
create index if not exists user_coding_activity_date_idx
  on user_coding_activity (activity_date, user_id);

insert into coding_challenges (id, title, description, language, experience)
values (
  '12000000-0000-4000-8000-000000000001',
  '12-Week LeetCode Challenge',
  'A structured 12-week problem-solving journey, progressing from Python fundamentals to core data structures and algorithms.',
  'Python 3',
  'Absolute beginners'
)
on conflict (id) do nothing;

insert into challenge_weeks (challenge_id, week_number, title, topic)
values
  ('12000000-0000-4000-8000-000000000001', 1, 'Python Fundamentals', 'Python Fundamentals'),
  ('12000000-0000-4000-8000-000000000001', 2, 'Arrays and Iteration', 'Arrays and Iteration'),
  ('12000000-0000-4000-8000-000000000001', 3, 'Strings and Basic Problem-Solving', 'Strings and Basic Problem-Solving'),
  ('12000000-0000-4000-8000-000000000001', 4, 'Hash Maps and Sets', 'Hash Maps and Sets'),
  ('12000000-0000-4000-8000-000000000001', 5, 'Two Pointers', 'Two Pointers'),
  ('12000000-0000-4000-8000-000000000001', 6, 'Sliding Window', 'Sliding Window'),
  ('12000000-0000-4000-8000-000000000001', 7, 'Stacks and Queues', 'Stacks and Queues'),
  ('12000000-0000-4000-8000-000000000001', 8, 'Binary Search', 'Binary Search'),
  ('12000000-0000-4000-8000-000000000001', 9, 'Linked Lists', 'Linked Lists'),
  ('12000000-0000-4000-8000-000000000001', 10, 'Recursion and Backtracking', 'Recursion and Backtracking'),
  ('12000000-0000-4000-8000-000000000001', 11, 'Binary Trees', 'Binary Trees'),
  ('12000000-0000-4000-8000-000000000001', 12, 'Graphs and Dynamic Programming', 'Graphs and Dynamic Programming')
on conflict (challenge_id, week_number) do nothing;

with seed(week_number, sort_order, name) as (
  values
    (1, 1, 'Add Two Integers'),
    (1, 2, 'Convert the Temperature'),
    (1, 3, 'Fizz Buzz'),
    (1, 4, 'Running Sum of 1D Array'),
    (1, 5, 'Richest Customer Wealth'),
    (2, 1, 'Build Array from Permutation'),
    (2, 2, 'Number of Good Pairs'),
    (2, 3, 'Shuffle the Array'),
    (2, 4, 'Final Value of Variable After Performing Operations'),
    (2, 5, 'Maximum Number of Words Found in Sentences'),
    (3, 1, 'Merge Strings Alternately'),
    (3, 2, 'Check If Two String Arrays Are Equivalent'),
    (3, 3, 'Truncate Sentence'),
    (3, 4, 'Sorting the Sentence'),
    (3, 5, 'Roman to Integer'),
    (4, 1, 'Two Sum'),
    (4, 2, 'Contains Duplicate'),
    (4, 3, 'Valid Anagram'),
    (4, 4, 'Ransom Note'),
    (4, 5, 'Majority Element'),
    (5, 1, 'Valid Palindrome'),
    (5, 2, 'Reverse String'),
    (5, 3, 'Move Zeroes'),
    (5, 4, 'Squares of a Sorted Array'),
    (5, 5, 'Is Subsequence'),
    (6, 1, 'Maximum Average Subarray I'),
    (6, 2, 'Maximum Number of Vowels in a Substring of Given Length'),
    (6, 3, 'Number of Sub-arrays of Size K and Average Greater Than or Equal to Threshold'),
    (6, 4, 'Longest Substring Without Repeating Characters'),
    (6, 5, 'Minimum Size Subarray Sum'),
    (7, 1, 'Valid Parentheses'),
    (7, 2, 'Remove All Adjacent Duplicates in String'),
    (7, 3, 'Backspace String Compare'),
    (7, 4, 'Evaluate Reverse Polish Notation'),
    (7, 5, 'Daily Temperatures'),
    (8, 1, 'Binary Search'),
    (8, 2, 'Search Insert Position'),
    (8, 3, 'Guess Number Higher or Lower'),
    (8, 4, 'First Bad Version'),
    (8, 5, 'Search in Rotated Sorted Array'),
    (9, 1, 'Convert Binary Number in a Linked List to Integer'),
    (9, 2, 'Middle of the Linked List'),
    (9, 3, 'Reverse Linked List'),
    (9, 4, 'Merge Two Sorted Lists'),
    (9, 5, 'Linked List Cycle'),
    (10, 1, 'Fibonacci Number'),
    (10, 2, 'Pow(x, n)'),
    (10, 3, 'Subsets'),
    (10, 4, 'Combinations'),
    (10, 5, 'Permutations'),
    (11, 1, 'Maximum Depth of Binary Tree'),
    (11, 2, 'Same Tree'),
    (11, 3, 'Invert Binary Tree'),
    (11, 4, 'Symmetric Tree'),
    (11, 5, 'Binary Tree Level Order Traversal'),
    (12, 1, 'Climbing Stairs'),
    (12, 2, 'Pascal''s Triangle'),
    (12, 3, 'Flood Fill'),
    (12, 4, 'Find if Path Exists in Graph'),
    (12, 5, 'Number of Islands')
)
insert into challenge_problems (week_id, sort_order, seed_key, name, topic)
select
  w.id,
  s.sort_order,
  'week-' || lpad(s.week_number::text, 2, '0') || '-problem-' || lpad(s.sort_order::text, 2, '0'),
  s.name,
  w.topic
from seed s
join challenge_weeks w
  on w.challenge_id = '12000000-0000-4000-8000-000000000001'
 and w.week_number = s.week_number
on conflict do nothing;

do $$
declare
  t text;
begin
  foreach t in array array[
    'coding_challenges',
    'challenge_weeks',
    'challenge_problems',
    'user_challenge_progress',
    'user_problem_notes',
    'user_achievements',
    'user_coding_activity'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format(
      'create policy coding_active_only on %I as restrictive for all to authenticated using (public.is_active()) with check (public.is_active())',
      t
    );
  end loop;
end $$;

create policy coding_challenge_read on coding_challenges
  for select to authenticated using (active or is_admin());
create policy coding_challenge_admin on coding_challenges
  for all to authenticated using (is_admin()) with check (is_admin());

create policy coding_week_read on challenge_weeks
  for select to authenticated using (
    is_admin() or exists (
      select 1 from coding_challenges c
      where c.id = challenge_id and c.active
    )
  );
create policy coding_week_admin on challenge_weeks
  for all to authenticated using (is_admin()) with check (is_admin());

create policy coding_problem_read on challenge_problems
  for select to authenticated using (
    is_admin()
    or exists (
      select 1
      from challenge_weeks w
      join coding_challenges c on c.id = w.challenge_id
      where w.id = week_id and c.active and archived_at is null
    )
    or exists (
      select 1 from user_challenge_progress p
      where p.problem_id = id and p.user_id = auth.uid()
    )
  );
create policy coding_problem_admin on challenge_problems
  for all to authenticated using (is_admin()) with check (is_admin());

create policy coding_progress_read on user_challenge_progress
  for select to authenticated using (user_id = auth.uid() or is_admin());
create policy coding_notes_own on user_problem_notes
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
create policy coding_achievements_read on user_achievements
  for select to authenticated using (user_id = auth.uid() or is_admin());
create policy coding_activity_read on user_coding_activity
  for select to authenticated using (user_id = auth.uid() or is_admin());

grant select on coding_challenges, challenge_weeks, challenge_problems,
  user_challenge_progress, user_achievements, user_coding_activity to authenticated;
grant insert, update, delete on coding_challenges, challenge_weeks, challenge_problems to authenticated;
grant select, insert, update, delete on user_problem_notes to authenticated;
revoke insert, update, delete on user_challenge_progress, user_achievements, user_coding_activity
  from anon, authenticated;
revoke all on coding_challenges, challenge_weeks, challenge_problems,
  user_challenge_progress, user_problem_notes, user_achievements, user_coding_activity from anon;

create or replace function protect_coding_challenge_delete() returns trigger
language plpgsql set search_path = public as $$
begin
  raise exception 'Challenge content cannot be deleted; archive problems instead';
end $$;

create trigger coding_challenge_no_delete
  before delete on coding_challenges
  for each row execute function protect_coding_challenge_delete();
create trigger coding_week_no_delete
  before delete on challenge_weeks
  for each row execute function protect_coding_challenge_delete();
create trigger coding_problem_no_delete
  before delete on challenge_problems
  for each row execute function protect_coding_challenge_delete();

create or replace function protect_coding_week_identity() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.id is distinct from old.id
    or new.challenge_id is distinct from old.challenge_id
    or new.week_number is distinct from old.week_number then
    raise exception 'Week identity and number cannot be changed';
  end if;
  return new;
end $$;

create trigger challenge_weeks_protect_identity
  before update on challenge_weeks
  for each row execute function protect_coding_week_identity();

create trigger coding_challenges_touch_updated_at
  before update on coding_challenges
  for each row execute function touch_updated_at();
create trigger challenge_weeks_touch_updated_at
  before update on challenge_weeks
  for each row execute function touch_updated_at();
create trigger challenge_problems_touch_updated_at
  before update on challenge_problems
  for each row execute function touch_updated_at();
create trigger user_problem_notes_touch_updated_at
  before update on user_problem_notes
  for each row execute function touch_updated_at();

create or replace function coding_problem_points(p_difficulty text) returns integer
language sql immutable set search_path = public as $$
  select case p_difficulty when 'Easy' then 10 when 'Medium' then 20 when 'Hard' then 30 else 0 end
$$;
revoke all on function coding_problem_points(text) from public, anon, authenticated;

create or replace function coding_week_is_complete(p_user_id uuid, p_week_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
      select 1 from challenge_problems cp
      where cp.week_id = p_week_id and cp.archived_at is null
    )
    and not exists (
      select 1
      from challenge_problems cp
      left join user_challenge_progress p
        on p.problem_id = cp.id and p.user_id = p_user_id and p.status = 'solved'
      where cp.week_id = p_week_id and cp.archived_at is null and p.problem_id is null
    )
$$;

create or replace function coding_challenge_is_complete(p_user_id uuid, p_challenge_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select (
      select count(*)
      from challenge_weeks w
      join challenge_problems cp on cp.week_id = w.id and cp.archived_at is null
      where w.challenge_id = p_challenge_id
    ) = 60
    and not exists (
      select 1
      from challenge_weeks w
      join challenge_problems cp on cp.week_id = w.id and cp.archived_at is null
      left join user_challenge_progress p
        on p.problem_id = cp.id and p.user_id = p_user_id and p.status = 'solved'
      where w.challenge_id = p_challenge_id and p.problem_id is null
    )
$$;

create or replace function coding_user_streak(p_user_id uuid, p_longest boolean default false) returns integer
language sql stable security definer set search_path = public as $$
  with daily as (
    select activity_date,
      row_number() over (order by activity_date desc)::integer as reverse_position,
      row_number() over (order by activity_date)::integer as forward_position
    from user_coding_activity
    where user_id = p_user_id
  ),
  latest as (
    select max(activity_date) as activity_date from daily
  ),
  current_run as (
    select count(*)::integer as days
    from daily d cross join latest l
    where d.activity_date = l.activity_date - (d.reverse_position - 1)
  ),
  longest_run as (
    select coalesce(max(run_length), 0)::integer as days
    from (
      select count(*) as run_length
      from daily
      group by activity_date - forward_position
    ) streaks
  )
  select case
    when p_longest then (select days from longest_run)
    when (select activity_date from latest) >= (now() at time zone 'Asia/Colombo')::date - 1
      then (select days from current_run)
    else 0
  end
$$;

create or replace function recalculate_coding_activity(p_user_id uuid, p_day date) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_solved_count integer;
begin
  if p_day is null then
    return;
  end if;

  perform pg_advisory_xact_lock(hashtext(p_user_id::text || ':' || p_day::text));

  select count(*) into v_solved_count
  from user_challenge_progress p
  where p.user_id = p_user_id
    and p.status = 'solved'
    and (p.completed_at at time zone 'Asia/Colombo')::date = p_day;

  if v_solved_count = 0 then
    delete from user_coding_activity
    where user_id = p_user_id and activity_date = p_day;
  else
    insert into user_coding_activity (user_id, activity_date, solved_count)
    values (p_user_id, p_day, v_solved_count)
    on conflict (user_id, activity_date)
    do update set solved_count = excluded.solved_count;
  end if;
end $$;

create or replace function coding_notify(
  p_user_id uuid,
  p_dedupe_key text,
  p_type text,
  p_message text
) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into notifications (user_id, type, message, link, challenge_dedupe_key)
  values (p_user_id, p_type, p_message, '/challenge', p_dedupe_key)
  on conflict (challenge_dedupe_key) where challenge_dedupe_key is not null do nothing;
end $$;

create or replace function award_coding_achievement(p_user_id uuid, p_key text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_inserted text;
  v_message text;
begin
  insert into user_achievements (user_id, achievement_key)
  values (p_user_id, p_key)
  on conflict (user_id, achievement_key) do nothing
  returning achievement_key into v_inserted;

  if v_inserted is null then
    return;
  end if;

  v_message := case p_key
    when 'first_step' then 'Achievement unlocked: First Step'
    when 'getting_started' then 'Achievement unlocked: Getting Started'
    when 'problem_solver' then 'Achievement unlocked: Problem Solver'
    when 'halfway_there' then 'Achievement unlocked: Halfway There'
    when 'consistent_coder' then 'Achievement unlocked: Consistent Coder'
    when 'weekly_champion' then 'Achievement unlocked: Weekly Champion'
    when 'challenge_master' then 'Achievement unlocked: Challenge Master'
    when 'algorithm_explorer' then 'Achievement unlocked: Algorithm Explorer'
  end;

  perform coding_notify(
    p_user_id,
    'coding:achievement:' || p_user_id::text || ':' || p_key,
    'coding_achievement',
    v_message
  );
end $$;

create or replace function award_coding_achievements(p_user_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_solved integer;
  v_challenge_id uuid;
begin
  select c.id into v_challenge_id
  from coding_challenges c
  order by c.created_at
  limit 1;

  select count(*) into v_solved
  from user_challenge_progress p
  join challenge_problems cp on cp.id = p.problem_id
  join challenge_weeks w on w.id = cp.week_id
  where p.user_id = p_user_id and p.status = 'solved' and cp.archived_at is null
    and w.challenge_id = v_challenge_id;

  if v_solved >= 1 then perform award_coding_achievement(p_user_id, 'first_step'); end if;
  if v_solved >= 5 then perform award_coding_achievement(p_user_id, 'getting_started'); end if;
  if v_solved >= 10 then perform award_coding_achievement(p_user_id, 'problem_solver'); end if;
  if v_solved >= 30 then perform award_coding_achievement(p_user_id, 'halfway_there'); end if;
  if coding_user_streak(p_user_id) >= 7 then
    perform award_coding_achievement(p_user_id, 'consistent_coder');
  end if;

  if exists (
    select 1 from challenge_weeks w
    where w.challenge_id = v_challenge_id
      and coding_week_is_complete(p_user_id, w.id)
  ) then
    perform award_coding_achievement(p_user_id, 'weekly_champion');
  end if;

  if v_solved >= 60 and coding_challenge_is_complete(p_user_id, v_challenge_id) then
    perform award_coding_achievement(p_user_id, 'challenge_master');
  end if;

  if not exists (
    select 1 from challenge_weeks w
    where w.challenge_id = v_challenge_id
      and not exists (
        select 1 from challenge_problems cp
        join user_challenge_progress p on p.problem_id = cp.id
        where cp.week_id = w.id and cp.archived_at is null
          and p.user_id = p_user_id and p.status = 'solved'
      )
  ) then
    perform award_coding_achievement(p_user_id, 'algorithm_explorer');
  end if;
end $$;

create or replace function set_coding_problem_status(p_problem_id uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_user_id uuid := auth.uid();
  v_problem challenge_problems%rowtype;
  v_challenge_id uuid;
  v_week_number smallint;
  v_active boolean;
  v_sequential boolean;
  v_starts_on date;
  v_ends_on date;
  v_old_status text;
  v_old_completed_at timestamptz;
  v_new_completed_at timestamptz;
  v_is_unmark boolean;
  v_was_week_complete boolean;
  v_is_week_complete boolean;
  v_was_challenge_complete boolean;
  v_is_challenge_complete boolean;
  v_today date := (now() at time zone 'Asia/Colombo')::date;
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

  select w.challenge_id, w.week_number, c.active, c.sequential_access, c.starts_on, c.ends_on
    into v_challenge_id, v_week_number, v_active, v_sequential, v_starts_on, v_ends_on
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
  if not v_is_unmark and ((v_starts_on is not null and v_today < v_starts_on)
    or (v_ends_on is not null and v_today > v_ends_on)) then
    raise exception 'The challenge is outside its active dates';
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
    count(*) filter (where counts.total > 0 and counts.solved = counts.total)::integer as completed_weeks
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
      'starts_on', c.starts_on,
      'ends_on', c.ends_on,
      'active', c.active,
      'sequential_access', c.sequential_access
    ),
    'solved', s.total,
    'remaining', greatest(t.total - s.total, 0),
    'total', t.total,
    'completion_percent', case when t.total = 0 then 0 else round(s.total * 100.0 / t.total, 1) end,
    'current_week', case
      when c.starts_on is null then null
      when v_today < c.starts_on then 1
      else least(12, greatest(1, ((v_today - c.starts_on) / 7) + 1))
    end,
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

create or replace function announce_coding_week(p_week_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_week challenge_weeks%rowtype;
begin
  if not is_admin() then
    raise exception 'Not authorised';
  end if;

  select * into v_week
  from challenge_weeks
  where id = p_week_id
  for update;
  if not found then
    raise exception 'Week not found';
  end if;
  if v_week.announced_at is not null then
    return;
  end if;

  update challenge_weeks set announced_at = now() where id = p_week_id;
  insert into notifications (user_id, type, message, link, challenge_dedupe_key)
  select p.id, 'coding_new_week',
    'Week ' || lpad(v_week.week_number::text, 2, '0') || ' is ready: ' || v_week.title,
    '/challenge?tab=weekly',
    'coding:new-week:' || p.id::text || ':' || p_week_id::text
  from profiles p
  where p.status = 'active'
  on conflict (challenge_dedupe_key) where challenge_dedupe_key is not null do nothing;
end $$;

create or replace function queue_coding_deadline_notifications() returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_today date := (now() at time zone 'Asia/Colombo')::date;
  v_inserted integer;
begin
  insert into notifications (user_id, type, message, link, challenge_dedupe_key)
  select distinct p.user_id, 'coding_deadline',
    'The Coding Challenge deadline is approaching.',
    '/challenge',
    'coding:deadline:' || c.id::text || ':' || p.user_id::text || ':' || c.ends_on::text
  from coding_challenges c
  join challenge_weeks w on w.challenge_id = c.id
  join challenge_problems cp on cp.week_id = w.id and cp.archived_at is null
  join user_challenge_progress p on p.problem_id = cp.id
  join profiles profile on profile.id = p.user_id and profile.status = 'active'
  where c.active and c.ends_on between v_today and v_today + 2
  on conflict (challenge_dedupe_key) where challenge_dedupe_key is not null do nothing;

  get diagnostics v_inserted = row_count;
  return v_inserted;
end $$;

create or replace function reset_user_coding_challenge(p_user_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_progress_count integer;
  v_achievement_count integer;
  v_activity_count integer;
begin
  if not is_admin() then
    raise exception 'Not authorised';
  end if;
  if not exists (select 1 from profiles where id = p_user_id) then
    raise exception 'Participant not found';
  end if;

  perform pg_advisory_xact_lock(hashtext(p_user_id::text));

  select count(*) into v_progress_count from user_challenge_progress where user_id = p_user_id;
  select count(*) into v_achievement_count from user_achievements where user_id = p_user_id;
  select count(*) into v_activity_count from user_coding_activity where user_id = p_user_id;

  delete from user_challenge_progress where user_id = p_user_id;
  delete from user_achievements where user_id = p_user_id;
  delete from user_coding_activity where user_id = p_user_id;

  insert into activity_logs (actor_id, action, entity, entity_id, old_data, new_data)
  values (
    auth.uid(),
    'coding_challenge_reset',
    'coding_challenge_participant',
    p_user_id,
    jsonb_build_object(
      'progress_rows', v_progress_count,
      'achievements', v_achievement_count,
      'activity_days', v_activity_count
    ),
    jsonb_build_object('notes_preserved', true)
  );

  return jsonb_build_object(
    'progress_rows', v_progress_count,
    'achievements', v_achievement_count,
    'activity_days', v_activity_count
  );
end $$;

revoke all on function coding_week_is_complete(uuid, uuid),
  coding_challenge_is_complete(uuid, uuid),
  coding_user_streak(uuid, boolean),
  recalculate_coding_activity(uuid, date),
  coding_notify(uuid, text, text, text),
  award_coding_achievement(uuid, text),
  award_coding_achievements(uuid)
  from public, anon, authenticated;
revoke all on function set_coding_problem_status(uuid, text),
  get_my_coding_challenge_stats(),
  announce_coding_week(uuid),
  reset_user_coding_challenge(uuid),
  queue_coding_deadline_notifications()
  from public, anon, authenticated;
grant execute on function set_coding_problem_status(uuid, text),
  get_my_coding_challenge_stats() to authenticated;
grant execute on function announce_coding_week(uuid),
  reset_user_coding_challenge(uuid) to authenticated;
grant execute on function queue_coding_deadline_notifications() to service_role;
