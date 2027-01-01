import { db, getUser } from "@/lib/supabase";
import type { AdminParticipant } from "../../types";

function csvCell(value: string | number) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

export async function GET() {
  const [supabase, user] = await Promise.all([db(), getUser()]);
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { data: isAdmin, error: roleError } = await supabase.rpc("is_admin");
  if (roleError) return Response.json({ error: roleError.message }, { status: 500 });
  if (!isAdmin) return new Response("Forbidden", { status: 403 });

  const { data, error } = await supabase.rpc("get_coding_challenge_admin_progress");
  if (error) return Response.json({ error: error.message }, { status: 500 });
  const participants = (data ?? []) as unknown as AdminParticipant[];
  const header = [
    "participant_name",
    "solved",
    "active_problem_total",
    "completion_percent",
    "points",
    "current_streak",
    "longest_streak",
    ...Array.from({ length: 12 }, (_, index) => `week_${String(index + 1).padStart(2, "0")}_solved`),
  ];
  const rows = participants.map((participant) => [
    participant.full_name,
    participant.solved_count,
    participant.total_count,
    participant.completion_percent,
    participant.points,
    participant.current_streak,
    participant.longest_streak,
    ...Array.from({ length: 12 }, (_, index) =>
      participant.weekly_progress.find((week) => week.week_number === index + 1)?.solved ?? 0,
    ),
  ]);
  const content = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");

  return new Response(`\uFEFF${content}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="coding-challenge-progress.csv"',
      "Cache-Control": "no-store",
    },
  });
}
