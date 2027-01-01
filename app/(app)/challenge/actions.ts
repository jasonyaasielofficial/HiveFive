"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, getUser } from "@/lib/supabase";

const problemIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function challengeRedirect(message: string, isError = false): never {
  const key = isError ? "error" : "msg";
  redirect(`/challenge?tab=weekly&${key}=${encodeURIComponent(message)}`);
}

async function signedInContext() {
  const [supabase, user] = await Promise.all([db(), getUser()]);
  if (!user) redirect("/auth/login");
  return { supabase, user };
}

export async function setCodingProblemStatus(problemId: string, status: string) {
  if (!problemIdPattern.test(problemId) || !["not_started", "in_progress", "solved"].includes(status)) {
    challengeRedirect("That problem update is not valid.", true);
  }

  const { supabase } = await signedInContext();
  const { error } = await supabase.rpc("set_coding_problem_status", {
    p_problem_id: problemId,
    p_status: status,
  });
  if (error) challengeRedirect(error.message, true);

  revalidatePath("/challenge");
  revalidatePath("/challenge/admin");
  challengeRedirect(status === "solved" ? "Progress updated. Nice work!" : "Progress updated.");
}

export async function saveCodingProblemNote(problemId: string, formData: FormData) {
  const notes = formData.get("notes");
  if (!problemIdPattern.test(problemId) || typeof notes !== "string" || notes.length > 5000) {
    challengeRedirect("Notes must be under 5,000 characters.", true);
  }

  const { supabase, user } = await signedInContext();
  const { error } = await supabase.from("user_problem_notes").upsert(
    { user_id: user.id, problem_id: problemId, notes },
    { onConflict: "user_id,problem_id" },
  );
  if (error) challengeRedirect(error.message, true);

  revalidatePath("/challenge");
  challengeRedirect("Private note saved.");
}
