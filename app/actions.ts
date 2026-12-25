"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";

const site = process.env.NEXT_PUBLIC_SITE_URL;
const back = (mode: string, msg: string): never => redirect(`/auth/${mode}?msg=${encodeURIComponent(msg)}`);

export async function authenticate(mode: string, form: FormData) {
  const supabase = await db();
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const name = String(form.get("name") ?? "").trim();
  if ((mode === "register" || mode === "reset") && password.length < 8) back(mode, "Use at least 8 characters for your password.");

  if (mode === "register") {
    if (!name || name.length > 100) back(mode, "Enter your full name (up to 100 characters).");
    const { data, error } = await supabase.auth.signUp({ email, password,
      options: { data: { full_name: name }, emailRedirectTo: `${site}/auth/confirm` } });
    if (error) back(mode, error.message);
    if (data.session) redirect("/dashboard");
    back(mode, "Check your email to confirm your account.");
  }
  if (mode === "forgot") {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${site}/auth/confirm?next=/auth/reset` });
    back(mode, error?.message ?? "If that account exists, a reset link is on its way.");
  }
  const { error } = mode === "reset"
    ? await supabase.auth.updateUser({ password })
    : await supabase.auth.signInWithPassword({ email, password });
  if (error) back(mode, error.message);
  redirect("/dashboard");
}

export async function signInWithGoogle() {
  const supabase = await db();
  const redirectUrl = `${site}/auth/confirm`;
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: redirectUrl,
      queryParams: {
        prompt: "select_account",
      },
    },
  });
  if (error) redirect("/auth/login?msg=" + encodeURIComponent(error.message));
  if (!data.url) redirect("/auth/login?msg=" + encodeURIComponent("Google sign-in is unavailable."));
  redirect(data.url);
}

export async function logout() {
  await (await db()).auth.signOut();
  redirect("/auth/login");
}
