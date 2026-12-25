"use server";

import { createClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";

export type DeleteAccountState = { error?: string };

export async function deleteAccount(_previous: DeleteAccountState, form: FormData): Promise<DeleteAccountState> {
  const supabase = await db();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return { error: "Your session has expired. Sign in again before deleting your account." };
  }

  if (form.get("confirmation") !== "DELETE") {
    return { error: "Type DELETE exactly to confirm account removal." };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !serviceRoleKey) {
    return { error: "Account deletion is unavailable because server-side Supabase credentials are not configured." };
  }

  const admin = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    if (error.message.toLowerCase().includes("legacy api keys are disabled")) {
      return {
        error:
          "Couldn't delete your account: the server's SUPABASE_SERVICE_ROLE_KEY is still using a disabled legacy JWT key. Update it in your hosting environment variables (e.g. Vercel) to your Supabase `sb_secret_...` key and redeploy.",
      };
    }
    return { error: `Couldn't delete your account: ${error.message}` };
  }

  redirect("/auth/login?msg=Your%20account%20has%20been%20deleted.");
}
