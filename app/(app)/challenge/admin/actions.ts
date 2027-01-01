"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, getUser } from "@/lib/supabase";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function adminRedirect(message: string, isError = false): never {
  const key = isError ? "error" : "msg";
  redirect(`/challenge/admin?${key}=${encodeURIComponent(message)}`);
}

async function adminClient() {
  const [supabase, user] = await Promise.all([db(), getUser()]);
  if (!user) redirect("/auth/login");
  const { data: admin, error } = await supabase.rpc("is_admin");
  if (error) throw new Error(`Could not verify administrator access: ${error.message}`);
  if (!admin) adminRedirect("Not authorised.", true);
  return supabase;
}

const field = (formData: FormData, name: string) => String(formData.get(name) ?? "").trim();

export async function saveChallengeSettings(formData: FormData) {
  const challengeId = field(formData, "challenge_id");
  const title = field(formData, "title");
  const description = field(formData, "description");
  const language = field(formData, "language");
  const experience = field(formData, "experience");
  const startsOn = field(formData, "starts_on") || null;
  const endsOn = field(formData, "ends_on") || null;
  const active = formData.has("active");

  if (!uuidPattern.test(challengeId) || !title || title.length > 160 || !language || language.length > 80 || !experience || experience.length > 120) {
    adminRedirect("Check the challenge title, language, and experience fields.", true);
  }
  if (startsOn && Number.isNaN(Date.parse(`${startsOn}T12:00:00Z`))) {
    adminRedirect("Enter a valid start date.", true);
  }
  if (startsOn && new Date(`${startsOn}T12:00:00Z`).getUTCDay() !== 1) {
    adminRedirect("The challenge start date must be a Monday.", true);
  }
  if (endsOn && Number.isNaN(Date.parse(`${endsOn}T12:00:00Z`))) {
    adminRedirect("Enter a valid end date.", true);
  }
  if (startsOn && endsOn && endsOn < startsOn) {
    adminRedirect("The end date cannot be before the start date.", true);
  }
  if (active && (!startsOn || !endsOn)) {
    adminRedirect("Set both challenge dates before activating it.", true);
  }

  const supabase = await adminClient();
  const { data, error } = await supabase
    .from("coding_challenges")
    .update({
      title,
      description: description || null,
      language,
      experience,
      starts_on: startsOn,
      ends_on: endsOn,
      active,
      sequential_access: formData.has("sequential_access"),
    })
    .eq("id", challengeId)
    .select("id");
  if (error) adminRedirect(error.message, true);
  if (!data?.length) adminRedirect("Challenge settings were not saved.", true);

  revalidatePath("/challenge");
  revalidatePath("/challenge/admin");
  adminRedirect("Challenge settings saved.");
}

export async function saveChallengeWeek(formData: FormData) {
  const weekId = field(formData, "week_id");
  const title = field(formData, "title");
  const topic = field(formData, "topic");
  const description = field(formData, "description");
  if (!uuidPattern.test(weekId) || !title || title.length > 160 || !topic || topic.length > 120) {
    adminRedirect("Check the week title and topic fields.", true);
  }

  const supabase = await adminClient();
  const { data, error } = await supabase
    .from("challenge_weeks")
    .update({ title, topic, description: description || null })
    .eq("id", weekId)
    .select("id");
  if (error) adminRedirect(error.message, true);
  if (!data?.length) adminRedirect("Week details were not saved.", true);

  revalidatePath("/challenge");
  revalidatePath("/challenge/admin");
  adminRedirect("Week details saved.");
}

export async function saveChallengeProblem(formData: FormData) {
  const problemId = field(formData, "problem_id");
  const weekId = field(formData, "week_id");
  const name = field(formData, "name");
  const topic = field(formData, "topic");
  const description = field(formData, "description");
  const difficulty = field(formData, "difficulty") || null;
  const leetcodeUrl = field(formData, "leetcode_url") || null;
  if (!uuidPattern.test(problemId) || !uuidPattern.test(weekId)) {
    adminRedirect("Choose a valid problem and week.", true);
  }
  if (difficulty && !["Easy", "Medium", "Hard"].includes(difficulty)) {
    adminRedirect("Choose Easy, Medium, Hard, or leave difficulty unset.", true);
  }

  const supabase = await adminClient();
  const { error } = await supabase.rpc("update_coding_problem", {
    p_problem_id: problemId,
    p_week_id: weekId,
    p_name: name,
    p_topic: topic,
    p_description: description,
    p_difficulty: difficulty,
    p_leetcode_url: leetcodeUrl,
    p_archived: formData.has("archived"),
  });
  if (error) adminRedirect(error.message, true);

  revalidatePath("/challenge");
  revalidatePath("/challenge/admin");
  adminRedirect("Problem details saved.");
}

export async function publishCodingWeekAnnouncement(formData: FormData) {
  const weekId = field(formData, "week_id");
  const title = field(formData, "title");
  const body = field(formData, "body");
  if (!uuidPattern.test(weekId)) adminRedirect("Choose a valid week.", true);

  const supabase = await adminClient();
  const { error } = await supabase.rpc("post_coding_week_announcement", {
    p_week_id: weekId,
    p_title: title,
    p_body: body,
  });
  if (error) adminRedirect(error.message, true);

  revalidatePath("/challenge");
  revalidatePath("/challenge/admin");
  revalidatePath("/announcements");
  adminRedirect("Weekly announcement published.");
}

export async function resetChallengeParticipant(userId: string) {
  if (!uuidPattern.test(userId)) adminRedirect("Choose a valid participant.", true);
  const supabase = await adminClient();
  const { error } = await supabase.rpc("reset_user_coding_challenge", { p_user_id: userId });
  if (error) adminRedirect(error.message, true);

  revalidatePath("/challenge");
  revalidatePath("/challenge/admin");
  adminRedirect("Participant progress reset. Private notes were preserved.");
}
