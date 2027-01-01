import { redirect } from "next/navigation";
import { db, getUser } from "@/lib/supabase";
import ChallengeDashboard from "./challenge-dashboard";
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

const tabs: ChallengeTab[] = ["overview", "progress", "weekly", "leaderboard", "achievements"];

export default async function ChallengePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const [supabase, user] = await Promise.all([db(), getUser()]);
  if (!user) redirect("/auth/login");

  const [
    statsResult,
    weeksResult,
    problemsResult,
    progressResult,
    notesResult,
    achievementsResult,
    adminResult,
    overallResult,
    weekResult,
    monthResult,
  ] = await Promise.all([
    supabase.rpc("get_my_coding_challenge_stats"),
    supabase.from("challenge_weeks").select("id,week_number,title,topic,description,announced_at").order("week_number"),
    supabase
      .from("challenge_problems")
      .select("id,week_id,sort_order,name,topic,description,difficulty,leetcode_url,archived_at")
      .order("sort_order"),
    supabase.from("user_challenge_progress").select("problem_id,status,started_at,completed_at"),
    supabase.from("user_problem_notes").select("problem_id,notes"),
    supabase.from("user_achievements").select("achievement_key,earned_at"),
    supabase.rpc("is_admin"),
    supabase.rpc("coding_challenge_leaderboard", { p_period: "overall" }),
    supabase.rpc("coding_challenge_leaderboard", { p_period: "week" }),
    supabase.rpc("coding_challenge_leaderboard", { p_period: "month" }),
  ]);

  const results = [
    ["challenge stats", statsResult.error],
    ["weeks", weeksResult.error],
    ["problems", problemsResult.error],
    ["progress", progressResult.error],
    ["private notes", notesResult.error],
    ["achievements", achievementsResult.error],
    ["administrator access", adminResult.error],
    ["overall leaderboard", overallResult.error],
    ["weekly leaderboard", weekResult.error],
    ["monthly leaderboard", monthResult.error],
  ] as const;
  const failed = results.find(([, error]) => error);
  if (failed?.[1]) throw new Error(`Could not load ${failed[0]}: ${failed[1].message}`);
  if (!statsResult.data) throw new Error("Challenge statistics were not returned.");
  if (typeof adminResult.data !== "boolean") throw new Error("Administrator access could not be verified.");

  const params = await searchParams;
  const tab = tabs.includes(params.tab as ChallengeTab) ? (params.tab as ChallengeTab) : "overview";

  return (
    <ChallengeDashboard
      key={tab}
      stats={statsResult.data as unknown as ChallengeStats}
      weeks={(weeksResult.data ?? []) as unknown as ChallengeWeek[]}
      problems={(problemsResult.data ?? []) as unknown as ChallengeProblem[]}
      progress={(progressResult.data ?? []) as unknown as ProblemProgress[]}
      notes={(notesResult.data ?? []) as unknown as ProblemNote[]}
      achievements={(achievementsResult.data ?? []) as unknown as UserAchievement[]}
      leaderboards={{
        overall: (overallResult.data ?? []) as unknown as LeaderboardEntry[],
        week: (weekResult.data ?? []) as unknown as LeaderboardEntry[],
        month: (monthResult.data ?? []) as unknown as LeaderboardEntry[],
      }}
      isAdmin={adminResult.data}
      initialTab={tab}
    />
  );
}
