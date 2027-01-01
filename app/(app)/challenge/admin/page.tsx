import { notFound, redirect } from "next/navigation";
import { Download, ExternalLink, Megaphone, Save, Settings2, Users } from "lucide-react";
import { db, getUser } from "@/lib/supabase";
import {
  publishCodingWeekAnnouncement,
  saveChallengeProblem,
  saveChallengeSettings,
  saveChallengeWeek,
} from "./actions";
import ResetForm from "./reset-form";
import type { AdminParticipant, ChallengeProblem, ChallengeWeek } from "../types";

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="hf-card p-4">
      <p className="text-xs font-medium text-[var(--muted)]">{label}</p>
      <p className="font-display mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}

export default async function ChallengeAdminPage() {
  const [supabase, user] = await Promise.all([db(), getUser()]);
  if (!user) redirect("/auth/login");
  const { data: isAdmin, error: roleError } = await supabase.rpc("is_admin");
  if (roleError) throw new Error(`Could not verify administrator access: ${roleError.message}`);
  if (!isAdmin) notFound();

  const [challengeResult, weeksResult, problemsResult, participantsResult] = await Promise.all([
    supabase.from("coding_challenges").select("*").limit(1).single(),
    supabase.from("challenge_weeks").select("id,week_number,title,topic,description,announced_at").order("week_number"),
    supabase
      .from("challenge_problems")
      .select("id,week_id,sort_order,name,topic,description,difficulty,leetcode_url,archived_at")
      .order("sort_order"),
    supabase.rpc("get_coding_challenge_admin_progress"),
  ]);
  const results = [
    ["challenge settings", challengeResult.error],
    ["weeks", weeksResult.error],
    ["problems", problemsResult.error],
    ["participant progress", participantsResult.error],
  ] as const;
  const failed = results.find(([, error]) => error);
  if (failed?.[1]) throw new Error(`Could not load ${failed[0]}: ${failed[1].message}`);

  const challenge = challengeResult.data;
  if (!challenge) throw new Error("The challenge settings row is missing.");
  const weeks = (weeksResult.data ?? []) as unknown as ChallengeWeek[];
  const problems = (problemsResult.data ?? []) as unknown as ChallengeProblem[];
  const participants = (participantsResult.data ?? []) as unknown as AdminParticipant[];
  const totalSolved = participants.reduce((sum, participant) => sum + participant.solved_count, 0);
  const totalPoints = participants.reduce((sum, participant) => sum + participant.points, 0);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--accent)]">Coding Challenge</p>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Admin tools</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">Manage the challenge and review participant progress. Private notes are never shown here.</p>
        </div>
        <a href="/challenge/admin/export" className="hf-btn-secondary">
          <Download size={15} /> Export CSV
        </a>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <Stat label="Participants with progress" value={participants.length} />
        <Stat label="Problems solved" value={totalSolved} />
        <Stat label="Points earned" value={totalPoints.toLocaleString()} />
      </section>

      <section className="hf-card space-y-4 p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Settings2 size={18} className="text-[var(--accent)]" />
          <h2 className="font-display text-lg font-bold">Challenge settings</h2>
        </div>
        <form action={saveChallengeSettings} className="grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="challenge_id" value={challenge.id} />
          <label className="space-y-1 text-xs font-semibold text-[var(--muted)] sm:col-span-2">
            <span>Challenge title</span>
            <input name="title" required maxLength={160} defaultValue={challenge.title} className="hf-input" />
          </label>
          <label className="space-y-1 text-xs font-semibold text-[var(--muted)] sm:col-span-2">
            <span>Description</span>
            <textarea name="description" rows={3} defaultValue={challenge.description ?? ""} className="hf-input" />
          </label>
          <label className="space-y-1 text-xs font-semibold text-[var(--muted)]">
            <span>Language</span>
            <input name="language" required maxLength={80} defaultValue={challenge.language} className="hf-input" />
          </label>
          <label className="space-y-1 text-xs font-semibold text-[var(--muted)]">
            <span>Experience level</span>
            <input name="experience" required maxLength={120} defaultValue={challenge.experience} className="hf-input" />
          </label>
          <label className="space-y-1 text-xs font-semibold text-[var(--muted)]">
            <span>Start date (Monday, Colombo time)</span>
            <input name="starts_on" type="date" defaultValue={challenge.starts_on ?? ""} className="hf-input" />
          </label>
          <label className="space-y-1 text-xs font-semibold text-[var(--muted)]">
            <span>End date</span>
            <input name="ends_on" type="date" defaultValue={challenge.ends_on ?? ""} className="hf-input" />
          </label>
          <div className="flex flex-wrap gap-x-5 gap-y-2 sm:col-span-2">
            <label className="inline-flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" name="active" defaultChecked={challenge.active} className="accent-[var(--accent)]" />
              Activate challenge
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" name="sequential_access" defaultChecked={challenge.sequential_access} className="accent-[var(--accent)]" />
              Require completing earlier weeks
            </label>
          </div>
          <button type="submit" className="hf-btn-primary w-fit">
            <Save size={15} /> Save settings
          </button>
        </form>
        <p className="text-xs text-[var(--muted)]">
          When sequential access is off, all weeks can be started. Turning it on is enforced by the database as well as the page.
        </p>
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="font-display text-xl font-bold">Weeks and problems</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">Difficulty and LeetCode links are unset until an administrator enters authoritative values.</p>
        </div>
        {weeks.map((week) => {
          const weekProblems = problems.filter((problem) => problem.week_id === week.id);
          return (
            <details key={week.id} className="hf-card overflow-hidden">
              <summary className="flex cursor-pointer list-none items-center gap-3 p-4 sm:p-5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--soft)] text-xs font-bold text-[var(--soft-fg)]">
                  {String(week.week_number).padStart(2, "0")}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{week.title}</span>
                  <span className="text-xs text-[var(--muted)]">{weekProblems.length} problems</span>
                </span>
                {week.announced_at && (
                  <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    Announcement sent
                  </span>
                )}
              </summary>
              <div className="space-y-4 border-t border-[var(--line)] p-3 sm:p-5">
                <form action={saveChallengeWeek} className="grid gap-3 rounded-xl bg-[var(--card-muted)] p-4 sm:grid-cols-2">
                  <input type="hidden" name="week_id" value={week.id} />
                  <label className="space-y-1 text-xs font-semibold text-[var(--muted)]">
                    <span>Week title</span>
                    <input name="title" required maxLength={160} defaultValue={week.title} className="hf-input" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-[var(--muted)]">
                    <span>Topic</span>
                    <input name="topic" required maxLength={120} defaultValue={week.topic} className="hf-input" />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-[var(--muted)] sm:col-span-2">
                    <span>Week details</span>
                    <textarea name="description" rows={2} defaultValue={week.description ?? ""} className="hf-input" />
                  </label>
                  <button type="submit" className="hf-btn-secondary w-fit py-1.5 text-xs">
                    <Save size={13} /> Save week
                  </button>
                </form>

                {!week.announced_at && (
                  <form action={publishCodingWeekAnnouncement} className="grid gap-3 rounded-xl border border-[var(--accent)]/20 p-4">
                    <input type="hidden" name="week_id" value={week.id} />
                    <div className="flex items-center gap-2">
                      <Megaphone size={15} className="text-[var(--accent)]" />
                      <h3 className="text-sm font-semibold">Post the weekly announcement</h3>
                    </div>
                    <input name="title" required maxLength={200} defaultValue={`Week ${String(week.week_number).padStart(2, "0")} is ready: ${week.title}`} className="hf-input" />
                    <textarea name="body" required maxLength={10000} rows={2} placeholder="Share a short, beginner-friendly message for participants." className="hf-input" />
                    <button type="submit" className="hf-btn-secondary w-fit py-1.5 text-xs">
                      <Megaphone size={13} /> Publish once
                    </button>
                  </form>
                )}

                <div className="space-y-3">
                  {weekProblems.map((problem) => (
                    <form key={problem.id} action={saveChallengeProblem} className="grid gap-3 rounded-xl border border-[var(--line)] p-4 sm:grid-cols-2">
                      <input type="hidden" name="problem_id" value={problem.id} />
                      <label className="space-y-1 text-xs font-semibold text-[var(--muted)] sm:col-span-2">
                        <span>Problem name</span>
                        <input name="name" required maxLength={200} defaultValue={problem.name} className="hf-input" />
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-[var(--muted)]">
                        <span>Topic</span>
                        <input name="topic" required maxLength={120} defaultValue={problem.topic} className="hf-input" />
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-[var(--muted)]">
                        <span>Week</span>
                        <select name="week_id" defaultValue={week.id} className="hf-input">
                          {weeks.map((item) => (
                            <option key={item.id} value={item.id}>Week {String(item.week_number).padStart(2, "0")} · {item.title}</option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-[var(--muted)]">
                        <span>Difficulty</span>
                        <select name="difficulty" defaultValue={problem.difficulty ?? ""} className="hf-input">
                          <option value="">Not provided</option>
                          <option value="Easy">Easy</option>
                          <option value="Medium">Medium</option>
                          <option value="Hard">Hard</option>
                        </select>
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-[var(--muted)]">
                        <span>LeetCode URL</span>
                        <input name="leetcode_url" type="url" placeholder="https://leetcode.com/problems/..." defaultValue={problem.leetcode_url ?? ""} className="hf-input" />
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-[var(--muted)] sm:col-span-2">
                        <span>Problem details</span>
                        <textarea name="description" rows={2} defaultValue={problem.description ?? ""} className="hf-input" />
                      </label>
                      <label className="inline-flex items-center gap-2 text-sm sm:col-span-2">
                        <input type="checkbox" name="archived" defaultChecked={!!problem.archived_at} className="accent-[var(--accent)]" />
                        Archive this problem (preserve completion history)
                      </label>
                      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                        <button type="submit" className="hf-btn-secondary py-1.5 text-xs">
                          <Save size={13} /> Save problem
                        </button>
                        {problem.leetcode_url && (
                          <a href={problem.leetcode_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline">
                            Preview link <ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                    </form>
                  ))}
                </div>
              </div>
            </details>
          );
        })}
      </section>

      <section className="hf-card space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display flex items-center gap-2 text-lg font-bold">
              <Users size={18} className="text-[var(--accent)]" /> Participant progress
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">Only challenge data is shown. Private notes are never returned.</p>
          </div>
          <a href="/challenge/admin/export" className="text-sm font-semibold text-[var(--accent)] hover:underline">Download CSV</a>
        </div>

        {participants.length ? (
          <div className="space-y-2">
            {participants.map((participant) => (
              <details key={participant.user_id} className="rounded-xl border border-[var(--line)] p-4">
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3">
                  {participant.avatar_url ? (
                    <img src={participant.avatar_url} alt="" className="h-9 w-9 rounded-full object-cover" />
                  ) : (
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--soft)] text-xs font-bold text-[var(--soft-fg)]">
                      {(participant.full_name || "HF").split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{participant.full_name || "Unnamed member"}</span>
                    <span className="text-xs text-[var(--muted)]">
                      {participant.solved_count}/{participant.total_count} solved · {participant.points} points · {participant.current_streak}-day streak
                    </span>
                  </span>
                  <span className="text-sm font-bold">{Math.round(participant.completion_percent)}%</span>
                </summary>
                <div className="mt-4 space-y-4 border-t border-[var(--line)] pt-4">
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {participant.weekly_progress.map((week) => (
                      <div key={week.week_number} className="rounded-lg bg-[var(--card-muted)] p-3 text-xs">
                        <p className="font-semibold">Week {String(week.week_number).padStart(2, "0")} · {week.title}</p>
                        <p className="mt-1 text-[var(--muted)]">{week.solved}/{week.total} solved{week.completed ? " · complete" : ""}</p>
                      </div>
                    ))}
                  </div>
                  {participant.problem_progress.length ? (
                    <ul className="divide-y divide-[var(--line)] text-sm">
                      {participant.problem_progress.map((problem) => (
                        <li key={problem.problem_id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                          <span>{problem.name} <span className="text-xs text-[var(--muted)]">· Week {String(problem.week_number).padStart(2, "0")}</span></span>
                          <span className="text-xs font-semibold">
                            {problem.status === "solved" ? `Solved ${problem.completed_at ? new Date(problem.completed_at).toLocaleDateString("en-GB", { timeZone: "Asia/Colombo" }) : ""}` : "In progress"}
                            {problem.archived ? " · archived" : ""}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-[var(--muted)]">No problem progress yet.</p>
                  )}
                  <ResetForm userId={participant.user_id} name={participant.full_name || "this participant"} />
                </div>
              </details>
            ))}
          </div>
        ) : (
          <p className="rounded-xl bg-[var(--card-muted)] p-5 text-center text-sm text-[var(--muted)]">
            No participants have started the challenge yet.
          </p>
        )}
      </section>
    </div>
  );
}
