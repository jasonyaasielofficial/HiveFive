"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Activity,
  ArrowUpRight,
  Award,
  BookOpenCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Code2,
  Flame,
  LockKeyhole,
  Medal,
  NotebookPen,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from "lucide-react";
import { saveCodingProblemNote, setCodingProblemStatus } from "./actions";
import type {
  AchievementKey,
  ChallengeProblem,
  ChallengeStats,
  ChallengeTab,
  ChallengeWeek,
  LeaderboardEntry,
  ProblemNote,
  ProblemProgress,
  UserAchievement,
} from "./types";

type Props = {
  stats: ChallengeStats;
  weeks: ChallengeWeek[];
  problems: ChallengeProblem[];
  progress: ProblemProgress[];
  notes: ProblemNote[];
  achievements: UserAchievement[];
  leaderboards: Record<"overall" | "week" | "month", LeaderboardEntry[]>;
  isAdmin: boolean;
  initialTab: ChallengeTab;
};

const tabLabels: Record<ChallengeTab, string> = {
  overview: "Overview",
  progress: "My Progress",
  weekly: "Weekly Challenges",
  leaderboard: "Leaderboard",
  achievements: "Achievements",
};

const achievementDetails: Array<{
  key: AchievementKey;
  title: string;
  detail: string;
  Icon: typeof Award;
}> = [
  { key: "first_step", title: "First Step", detail: "Solve your first problem.", Icon: Sparkles },
  { key: "getting_started", title: "Getting Started", detail: "Solve 5 problems.", Icon: BookOpenCheck },
  { key: "problem_solver", title: "Problem Solver", detail: "Solve 10 problems.", Icon: Target },
  { key: "halfway_there", title: "Halfway There", detail: "Solve 30 problems.", Icon: Medal },
  { key: "consistent_coder", title: "Consistent Coder", detail: "Keep a 7-day solve streak.", Icon: Flame },
  { key: "weekly_champion", title: "Weekly Champion", detail: "Complete every problem in one week.", Icon: Trophy },
  { key: "challenge_master", title: "Challenge Master", detail: "Solve all 60 problems.", Icon: Zap },
  { key: "algorithm_explorer", title: "Algorithm Explorer", detail: "Solve a problem in each of the 12 weeks.", Icon: Code2 },
];

const dateLabel = (date: string | null) =>
  date
    ? new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Colombo",
      }).format(new Date(date))
    : "No solves yet";

const statusLabels = {
  not_started: "Not Started",
  in_progress: "In Progress",
  solved: "Solved",
} as const;

const badgeStyle = {
  not_started: "border-[var(--line)] bg-[var(--card-muted)] text-[var(--muted)]",
  in_progress: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  solved: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
} as const;

function MetricCard({
  label,
  value,
  detail,
  Icon,
}: {
  label: string;
  value: string | number;
  detail: string;
  Icon: typeof Activity;
}) {
  return (
    <article className="hf-card min-w-0 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 text-[var(--muted)]">
        <span className="text-xs font-medium sm:text-sm">{label}</span>
        <Icon size={17} className="shrink-0 text-[var(--accent)]" />
      </div>
      <p className="font-display mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{value}</p>
      <p className="mt-1 text-xs text-[var(--muted)]">{detail}</p>
    </article>
  );
}

function CompletionBar({ solved, total }: { solved: number; total: number }) {
  const percent = total ? Math.min(100, Math.round((solved / total) * 100)) : 0;
  return (
    <div className="h-2 overflow-hidden rounded-full bg-[var(--card-muted)]">
      <div
        className="hf-progress-fill h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)]"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

function Overview({ stats }: { stats: ChallengeStats }) {
  const percent = Math.max(0, Math.min(100, stats.completion_percent));
  const currentWeek = stats.weekly.find((week) => week.week_number === stats.current_week);
  const ringStyle = {
    background: `conic-gradient(var(--accent) ${percent * 3.6}deg, var(--card-muted) 0deg)`,
  };

  return (
    <div className="space-y-4">
      <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <article className="hf-card hf-honeycomb-shimmer relative overflow-hidden p-5 sm:p-7">
          <div className="relative z-[1] flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="flex shrink-0 items-center gap-4">
              <div
                role="img"
                aria-label={`${percent}% complete`}
                className="hf-challenge-ring relative grid h-32 w-32 shrink-0 place-items-center rounded-full p-2"
                style={ringStyle}
              >
                <div className="grid h-full w-full place-items-center rounded-full bg-[var(--card)] text-center">
                  <div>
                    <span className="font-display text-3xl font-bold">{Math.round(percent)}%</span>
                    <span className="block text-[11px] text-[var(--muted)]">complete</span>
                  </div>
                </div>
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--muted)]">Your challenge</p>
                <p className="font-display mt-1 text-2xl font-bold">{stats.solved} / {stats.total}</p>
                <p className="mt-1 text-sm text-[var(--muted)]">{stats.remaining} problems remaining</p>
              </div>
            </div>
            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex items-center gap-2 text-[var(--accent)]">
                <Code2 size={18} />
                <span className="text-xs font-bold uppercase tracking-[0.14em]">Python 3 · 12 weeks</span>
              </div>
              <h2 className="font-display text-xl font-bold sm:text-2xl">{stats.challenge.title}</h2>
              <p className="max-w-xl text-sm text-[var(--muted)]">
                A steady path from Python fundamentals to core algorithms. Marking a problem solved is self-reported;
                HiveFive cannot verify LeetCode submissions.
              </p>
            </div>
          </div>
        </article>

        <article className="hf-card flex flex-col justify-between gap-5 p-5 sm:p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">Suggested next week</p>
            <div className="mt-2 flex items-start justify-between gap-3">
              <div>
                <p className="font-display text-3xl font-bold">
                  {stats.current_week
                    ? `Week ${String(stats.current_week).padStart(2, "0")}`
                    : stats.total > 0 && stats.solved === stats.total ? "Complete" : "—"}
                </p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {currentWeek?.title ??
                    (stats.total > 0 && stats.solved === stats.total
                      ? "You completed all 12 weeks. Congratulations!"
                      : "All available problems are complete.")}
                </p>
              </div>
              <CalendarDays size={20} className="mt-1 shrink-0 text-[var(--accent)]" />
            </div>
            <p className="text-xs text-[var(--muted)]">Your first incomplete week; work at your own pace.</p>
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-[var(--muted)]">This week</span>
              <span className="font-semibold">{currentWeek?.solved ?? 0}/{currentWeek?.total ?? 0}</span>
            </div>
            <CompletionBar solved={currentWeek?.solved ?? 0} total={currentWeek?.total ?? 0} />
          </div>
        </article>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Current streak" value={`${stats.current_streak} days`} detail="Consecutive days with a solve" Icon={Flame} />
        <MetricCard label="Longest streak" value={`${stats.longest_streak} days`} detail="Your personal best" Icon={Zap} />
        <MetricCard label="Points" value={stats.points.toLocaleString()} detail="Easy 10 · Medium 20 · Hard 30 + 25 per week; unset = 0" Icon={Trophy} />
        <MetricCard label="Active days" value={stats.active_days} detail={`Last activity: ${dateLabel(stats.last_activity)}`} Icon={Activity} />
      </section>

      <section className="hf-card space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold">Weekly progress</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">Each bar shows your solved problems for that week.</p>
          </div>
          <Link href="/challenge?tab=weekly" className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--accent)] hover:underline">
            View weeks <ArrowUpRight size={15} />
          </Link>
        </div>
        <div className="grid grid-cols-6 gap-2 sm:grid-cols-12">
          {stats.weekly.map((week) => {
            const height = week.total ? Math.max(6, (week.solved / week.total) * 100) : 0;
            return (
              <div key={week.week_number} className="flex min-w-0 flex-col items-center gap-1.5">
                <div className="flex h-24 w-full items-end overflow-hidden rounded-md bg-[var(--card-muted)] p-1">
                  <div
                    className={`w-full rounded-sm bg-gradient-to-t from-[var(--accent)] to-[var(--accent-2)] ${week.completed ? "hf-challenge-complete" : ""}`}
                    style={{ height: `${height}%` }}
                    title={`${week.solved} of ${week.total} solved`}
                  />
                </div>
                <span className="text-[10px] font-medium text-[var(--muted)]">W{String(week.week_number).padStart(2, "0")}</span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function ProgressView({ stats }: { stats: ChallengeStats }) {
  const leadingSpaces = stats.heatmap.length
    ? ((new Date(`${stats.heatmap[0].date}T12:00:00Z`).getUTCDay() + 6) % 7)
    : 0;

  return (
    <div className="space-y-4">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Solved" value={`${stats.solved} / ${stats.total}`} detail="Problems completed so far" Icon={CheckCircle2} />
        <MetricCard label="Completion" value={`${Math.round(stats.completion_percent)}%`} detail="Of the active challenge problems" Icon={Target} />
        <MetricCard label="Active days" value={stats.active_days} detail="Days with at least one solve" Icon={CalendarDays} />
        <MetricCard label="Last activity" value={dateLabel(stats.last_activity)} detail={`${stats.current_streak}-day current streak`} Icon={Activity} />
      </section>

      <section className="hf-card space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold">Your coding activity</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">A year of self-reported problem solves, grouped by Colombo dates.</p>
          </div>
          <span className="rounded-full bg-[var(--soft)] px-3 py-1 text-xs font-semibold text-[var(--soft-fg)]">
            {stats.active_days} active days
          </span>
        </div>
        {stats.heatmap.length ? (
          <div className="overflow-x-auto pb-2">
            <div className="inline-grid min-w-max grid-flow-col grid-rows-7 gap-1" role="grid" aria-label="Coding activity over the past year">
              {Array.from({ length: leadingSpaces }, (_, index) => (
                <span key={`spacer-${index}`} aria-hidden="true" />
              ))}
              {stats.heatmap.map((day) => {
                const level = day.solves === 0 ? 0 : day.solves === 1 ? 1 : day.solves <= 3 ? 2 : day.solves <= 5 ? 3 : 4;
                return (
                  <span
                    key={day.date}
                    role="gridcell"
                    aria-label={`${day.date}: ${day.solves} solved`}
                    title={`${day.date}: ${day.solves} solved`}
                    data-level={level}
                    className="hf-challenge-heatmap-cell h-3 w-3 rounded-[3px] border border-[var(--line)]/70"
                  />
                );
              })}
            </div>
          </div>
        ) : (
          <p className="rounded-xl bg-[var(--card-muted)] p-5 text-center text-sm text-[var(--muted)]">
            Your activity map will fill in as you mark problems solved.
          </p>
        )}
        <div className="flex items-center justify-end gap-1.5 text-[10px] text-[var(--muted)]">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((level) => (
            <span key={level} data-level={level} className="hf-challenge-heatmap-cell h-3 w-3 rounded-[3px] border border-[var(--line)]/70" />
          ))}
          <span>More</span>
        </div>
      </section>

      <section className="hf-card space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="font-display text-lg font-bold">Weekly performance</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">See how your pace changes as you move through the topics.</p>
        </div>
        <div className="space-y-3">
          {stats.weekly.map((week) => (
            <div key={week.week_number} className="grid grid-cols-[3.5rem_minmax(0,1fr)_3rem] items-center gap-3">
              <span className="text-xs font-semibold text-[var(--muted)]">Week {String(week.week_number).padStart(2, "0")}</span>
              <div className="min-w-0">
                <p className="mb-1 truncate text-xs">{week.title}</p>
                <CompletionBar solved={week.solved} total={week.total} />
              </div>
              <span className="text-right text-xs font-semibold">{week.solved}/{week.total}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function StatusBadge({ status }: { status: keyof typeof statusLabels }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${badgeStyle[status]}`}>
      {status === "solved" && <Check size={12} />}
      {statusLabels[status]}
    </span>
  );
}

function ProblemCard({
  problem,
  progress,
  note,
  locked,
}: {
  problem: ChallengeProblem;
  progress: ProblemProgress | undefined;
  note: string;
  locked: boolean;
}) {
  const status = progress?.status ?? "not_started";
  const displayStatus = status as keyof typeof statusLabels;

  return (
    <article className={`rounded-2xl border border-[var(--line)] bg-[var(--card)]/75 p-4 ${status === "solved" ? "hf-challenge-solved" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <h4 className="font-semibold leading-snug">{problem.name}</h4>
          <p className="text-xs text-[var(--muted)]">{problem.topic}</p>
        </div>
        <StatusBadge status={displayStatus} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-[var(--card-muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--muted)]">
          {problem.difficulty ?? "Difficulty not set"}
        </span>
        {problem.archived_at && (
          <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
            Archived · history kept
          </span>
        )}
        {problem.leetcode_url ? (
          <a
            href={problem.leetcode_url}
            target="_blank"
            rel="noreferrer"
            className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            Open LeetCode <ArrowUpRight size={13} />
          </a>
        ) : (
          <span className="ml-auto text-xs text-[var(--muted)]">LeetCode link not provided</span>
        )}
      </div>

      {problem.description && (
        <p className="mt-3 whitespace-pre-wrap text-sm text-[var(--muted)]">{problem.description}</p>
      )}
      {progress?.completed_at && (
        <p className="mt-2 text-xs text-[var(--muted)]">Solved {dateLabel(progress.completed_at)}</p>
      )}

      {locked ? (
        <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)]">
          <LockKeyhole size={13} /> Complete earlier weeks to unlock progress updates.
        </p>
      ) : problem.archived_at && status !== "solved" ? (
        <p className="mt-4 text-xs font-medium text-[var(--muted)]">This problem is archived; its history is preserved.</p>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          {status === "solved" ? (
            <form action={setCodingProblemStatus.bind(null, problem.id, "in_progress")}>
              <button type="submit" className="hf-btn-secondary py-1.5 text-xs">Unmark solved</button>
            </form>
          ) : (
            <>
              {status === "not_started" && (
                <form action={setCodingProblemStatus.bind(null, problem.id, "in_progress")}>
                  <button type="submit" className="hf-btn-secondary py-1.5 text-xs">Start problem</button>
                </form>
              )}
              <form action={setCodingProblemStatus.bind(null, problem.id, "solved")}>
                <button type="submit" className="hf-btn-primary py-1.5 text-xs">
                  <Check size={14} />
                  Mark solved
                </button>
              </form>
              {status === "in_progress" && (
                <form action={setCodingProblemStatus.bind(null, problem.id, "not_started")}>
                  <button type="submit" className="hf-btn-secondary py-1.5 text-xs">Clear status</button>
                </form>
              )}
            </>
          )}
        </div>
      )}

      <details className="mt-4 border-t border-[var(--line)] pt-3">
        <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-semibold text-[var(--muted)] hover:text-[var(--fg)]">
          <NotebookPen size={14} /> Private notes <ChevronDown size={13} className="ml-auto" />
        </summary>
        <form action={saveCodingProblemNote.bind(null, problem.id)} className="mt-3 space-y-2">
          <label className="sr-only" htmlFor={`note-${problem.id}`}>Private notes for {problem.name}</label>
          <textarea
            id={`note-${problem.id}`}
            name="notes"
            rows={3}
            maxLength={5000}
            defaultValue={note}
            placeholder="Jot down an idea or what you learned. Only you can see this."
            className="hf-input resize-y text-sm"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] text-[var(--muted)]">Private to you, including from admins.</span>
            <button type="submit" className="hf-btn-secondary py-1.5 text-xs">Save note</button>
          </div>
        </form>
      </details>
    </article>
  );
}

function WeeklyChallenges({
  stats,
  weeks,
  problems,
  progress,
  notes,
  active,
}: {
  stats: ChallengeStats;
  weeks: ChallengeWeek[];
  problems: ChallengeProblem[];
  progress: ProblemProgress[];
  notes: ProblemNote[];
  active: boolean;
}) {
  const progressById = new Map(progress.map((entry) => [entry.problem_id, entry]));
  const notesById = new Map(notes.map((entry) => [entry.problem_id, entry.notes]));
  if (!active) {
    return (
      <div className="hf-card flex flex-col items-center p-8 text-center">
        <LockKeyhole size={24} className="text-[var(--accent)]" />
        <h2 className="font-display mt-3 text-lg font-bold">The challenge is not open yet</h2>
        <p className="mt-1 max-w-md text-sm text-[var(--muted)]">
          An administrator will activate the challenge. Once it is open, you may work through it at your own pace. Your saved progress will appear here.
        </p>
      </div>
    );
  }
  if (!weeks.length) {
    return (
      <div className="hf-card p-8 text-center text-sm text-[var(--muted)]">
        Weekly challenge content is not available yet. Ask an administrator to check the challenge setup.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {weeks.map((week) => {
        const weekProblems = problems.filter((problem) => problem.week_id === week.id);
        const summary = stats.weekly.find((item) => item.week_number === week.week_number);
        const solved = summary?.solved ?? 0;
        const total = summary?.total ?? 0;
        const locked =
          stats.challenge.sequential_access &&
          week.week_number > 1 &&
          stats.weekly.some((item) => item.week_number < week.week_number && !item.completed);

        return (
          <details
            key={week.id}
            open={week.week_number === stats.current_week || summary?.completed}
            className={`hf-card overflow-hidden ${summary?.completed ? "hf-challenge-complete" : ""}`}
          >
            <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 p-4 sm:p-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--soft)] text-sm font-bold text-[var(--soft-fg)]">
                {String(week.week_number).padStart(2, "0")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{week.title}</span>
                <span className="mt-0.5 block text-xs text-[var(--muted)]">{week.topic}</span>
              </span>
              <span className="min-w-20 text-right text-xs font-semibold">{solved}/{total}</span>
              {summary?.completed ? (
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  Week complete
                </span>
              ) : (
                <span className="rounded-full bg-[var(--card-muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--muted)]">
                  {solved ? "In progress" : "Not started"}
                </span>
              )}
              <ChevronDown size={16} className="shrink-0 text-[var(--muted)]" />
            </summary>
            <div className="space-y-3 border-t border-[var(--line)] p-3 sm:p-4">
              {week.description && <p className="px-1 text-sm text-[var(--muted)]">{week.description}</p>}
              {weekProblems.length ? (
                weekProblems.map((problem) => (
                  <ProblemCard
                    key={problem.id}
                    problem={problem}
                    progress={progressById.get(problem.id)}
                    note={notesById.get(problem.id) ?? ""}
                    locked={locked}
                  />
                ))
              ) : (
                <p className="rounded-xl bg-[var(--card-muted)] p-4 text-sm text-[var(--muted)]">
                  No active problems are assigned to this week.
                </p>
              )}
            </div>
          </details>
        );
      })}
    </div>
  );
}

function Leaderboard({
  leaderboards,
}: {
  leaderboards: Props["leaderboards"];
}) {
  const [period, setPeriod] = useState<"overall" | "week" | "month">("overall");
  const labels = { overall: "Overall", week: "This Week", month: "This Month" } as const;
  const entries = leaderboards[period];

  return (
    <div className="space-y-4">
      <section className="hf-card flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
        <div>
          <h2 className="font-display text-lg font-bold">Community leaderboard</h2>
          <p className="mt-1 text-xs text-[var(--muted)]">Completions are self-reported and are not verified against LeetCode.</p>
        </div>
        <div className="flex rounded-xl border border-[var(--line)] bg-[var(--card-muted)] p-1" role="group" aria-label="Leaderboard time period">
          {(Object.keys(labels) as Array<keyof typeof labels>).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setPeriod(key)}
              aria-pressed={period === key}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                period === key ? "bg-[var(--card)] text-[var(--fg)] shadow-sm" : "text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              {labels[key]}
            </button>
          ))}
        </div>
      </section>

      {entries.length ? (
        <div className="hf-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] border-collapse text-left text-sm">
              <thead className="bg-[var(--card-muted)] text-xs text-[var(--muted)]">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Rank</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Member</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Solved</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Completion</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Points</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Streak</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {entries.map((entry, index) => {
                  const name = entry.display_name || "HiveFive member";
                  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
                  return (
                    <tr key={`${entry.leaderboard_rank}-${name}-${index}`} className={entry.is_current_user ? "bg-[var(--soft)]/65" : ""}>
                      <td className="px-4 py-3 font-bold">#{entry.leaderboard_rank}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          {entry.avatar_url ? (
                            <img src={entry.avatar_url} alt="" className="h-8 w-8 rounded-full object-cover" />
                          ) : (
                            <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-full bg-[var(--soft)] text-[10px] font-bold text-[var(--soft-fg)]">
                              {initials || "HF"}
                            </span>
                          )}
                          <span className="font-semibold">{name}{entry.is_current_user ? " (you)" : ""}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">{entry.solved_count}</td>
                      <td className="px-4 py-3">{Math.round(entry.completion_percent)}%</td>
                      <td className="px-4 py-3 font-semibold">{entry.points.toLocaleString()}</td>
                      <td className="px-4 py-3">{entry.current_streak}d</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="border-t border-[var(--line)] px-4 py-3 text-[11px] text-[var(--muted)]">
            {labels[period]} solves and points determine rank. Completion and streak show your current challenge totals.
          </p>
        </div>
      ) : (
        <div className="hf-card p-8 text-center">
          <Trophy size={24} className="mx-auto text-[var(--accent)]" />
          <h3 className="font-display mt-3 font-bold">The leaderboard is waiting for its first solve</h3>
          <p className="mt-1 text-sm text-[var(--muted)]">Mark a problem complete to join the challenge.</p>
        </div>
      )}
    </div>
  );
}

function Achievements({ earned }: { earned: UserAchievement[] }) {
  const earnedByKey = new Map(earned.map((achievement) => [achievement.achievement_key, achievement]));
  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {achievementDetails.map(({ key, title, detail, Icon }) => {
        const achievement = earnedByKey.get(key);
        return (
          <article
            key={key}
            className={`hf-card flex min-h-36 flex-col justify-between gap-4 p-4 ${achievement ? "border-[var(--accent)]/35 bg-[var(--soft)]/25" : "opacity-75"}`}
          >
            <div className="flex items-start justify-between gap-3">
              <span className={`rounded-xl p-2.5 ${achievement ? "bg-[var(--soft)] text-[var(--accent)]" : "bg-[var(--card-muted)] text-[var(--muted)]"}`}>
                <Icon size={19} />
              </span>
              {achievement ? <CheckCircle2 size={17} className="text-emerald-500" /> : <LockKeyhole size={15} className="text-[var(--muted)]" />}
            </div>
            <div>
              <h3 className="font-display font-bold">{title}</h3>
              <p className="mt-1 text-xs text-[var(--muted)]">{achievement ? `Earned ${dateLabel(achievement.earned_at)}` : detail}</p>
            </div>
          </article>
        );
      })}
    </section>
  );
}

export default function ChallengeDashboard({
  stats,
  weeks,
  problems,
  progress,
  notes,
  achievements,
  leaderboards,
  isAdmin,
  initialTab,
}: Props) {
  const [tab, setTab] = useState<ChallengeTab>(initialTab);
  const tabs: ChallengeTab[] = ["overview", "progress", "weekly", "leaderboard", "achievements"];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-[var(--accent)]">
            <span className="hex h-5 w-6 bg-[var(--brand-gold)]" />
            <span className="text-xs font-bold uppercase tracking-[0.16em]">HiveFive · Learn by doing</span>
          </div>
          <h1 className="font-display mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{stats.challenge.title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--muted)]">
            60 beginner-friendly Python 3 challenges, five at a time. Your progress is private where it should be and self-reported.
          </p>
        </div>
        {isAdmin && (
          <Link href="/challenge/admin" className="hf-btn-secondary w-fit">
            <Code2 size={15} /> Admin tools
          </Link>
        )}
      </header>

      {!stats.challenge.active && (
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
          The challenge is not active yet. {isAdmin ? "Use Admin tools to activate it when you are ready." : "An administrator will let everyone know when it opens."}
        </div>
      )}

      <nav className="hf-card flex gap-1 overflow-x-auto p-1.5" role="tablist" aria-label="Coding challenge sections">
        {tabs.map((item) => (
          <button
            key={item}
            id={`challenge-tab-${item}`}
            type="button"
            role="tab"
            aria-selected={tab === item}
            aria-controls="challenge-panel"
            onClick={() => setTab(item)}
            className={`shrink-0 rounded-xl px-3 py-2 text-xs font-semibold transition sm:px-4 sm:text-sm ${
              tab === item ? "bg-[var(--soft)] text-[var(--soft-fg)] shadow-sm" : "text-[var(--muted)] hover:bg-[var(--card-muted)] hover:text-[var(--fg)]"
            }`}
          >
            {tabLabels[item]}
          </button>
        ))}
      </nav>

      <main id="challenge-panel" role="tabpanel" aria-labelledby={`challenge-tab-${tab}`}>
        {tab === "overview" && <Overview stats={stats} />}
        {tab === "progress" && <ProgressView stats={stats} />}
        {tab === "weekly" && (
          <WeeklyChallenges
            stats={stats}
            weeks={weeks}
            problems={problems}
            progress={progress}
            notes={notes}
            active={stats.challenge.active}
          />
        )}
        {tab === "leaderboard" && <Leaderboard leaderboards={leaderboards} />}
        {tab === "achievements" && <Achievements earned={achievements} />}
      </main>

      <p className="pb-3 text-center text-xs text-[var(--muted)]">
        Progress is based on your self-reported solves.
      </p>
    </div>
  );
}
