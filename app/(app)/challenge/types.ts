export type ChallengeTab = "overview" | "progress" | "weekly" | "leaderboard" | "achievements";

export type ChallengeStats = {
  challenge: {
    id: string;
    title: string;
    description: string | null;
    language: string;
    experience: string;
    starts_on: string | null;
    ends_on: string | null;
    active: boolean;
    sequential_access: boolean;
  };
  solved: number;
  remaining: number;
  total: number;
  completion_percent: number;
  current_week: number | null;
  current_streak: number;
  longest_streak: number;
  points: number;
  active_days: number;
  last_activity: string | null;
  weekly: Array<{
    week_number: number;
    title: string;
    topic: string;
    solved: number;
    total: number;
    completed: boolean;
  }>;
  heatmap: Array<{ date: string; solves: number }>;
};

export type ChallengeWeek = {
  id: string;
  week_number: number;
  title: string;
  topic: string;
  description: string | null;
  announced_at: string | null;
};

export type ChallengeProblem = {
  id: string;
  week_id: string;
  sort_order: number;
  name: string;
  topic: string;
  description: string | null;
  difficulty: "Easy" | "Medium" | "Hard" | null;
  leetcode_url: string | null;
  archived_at: string | null;
};

export type ProblemProgress = {
  problem_id: string;
  status: "in_progress" | "solved";
  started_at: string;
  completed_at: string | null;
};

export type ProblemNote = {
  problem_id: string;
  notes: string;
};

export type AchievementKey =
  | "first_step"
  | "getting_started"
  | "problem_solver"
  | "halfway_there"
  | "consistent_coder"
  | "weekly_champion"
  | "challenge_master"
  | "algorithm_explorer";

export type UserAchievement = {
  achievement_key: AchievementKey;
  earned_at: string;
};

export type LeaderboardEntry = {
  leaderboard_rank: number;
  display_name: string;
  avatar_url: string | null;
  solved_count: number;
  completion_percent: number;
  points: number;
  current_streak: number;
  is_current_user: boolean;
};

export type AdminProblemProgress = {
  problem_id: string;
  name: string;
  week_number: number;
  week_title: string;
  status: "in_progress" | "solved";
  completed_at: string | null;
  archived: boolean;
};

export type AdminParticipant = {
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  solved_count: number;
  total_count: number;
  completion_percent: number;
  points: number;
  current_streak: number;
  longest_streak: number;
  weekly_progress: Array<{
    week_number: number;
    title: string;
    solved: number;
    total: number;
    completed: boolean;
  }>;
  problem_progress: AdminProblemProgress[];
};
