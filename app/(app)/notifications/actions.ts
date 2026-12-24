"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";

export async function markRead(id: string | null, link: string | null) {
  let q = (await db()).from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
  if (id) q = q.eq("id", id);
  await q;
  revalidatePath("/", "layout");
  redirect(link ?? "/notifications");
}

export async function savePreferences(form: FormData) {
  const supabase = await db();
  const uid = (await supabase.auth.getUser()).data.user!.id;
  const { error } = await supabase.from("notification_preferences").update({
    email_reminders: form.has("email_reminders"), project_updates: form.has("project_updates"), announcements: form.has("announcements"),
    reminder_days: form.getAll("days").map(Number) }).eq("user_id", uid);
  redirect(`/settings?msg=${encodeURIComponent(error?.message ?? "Saved.")}`);
}

export async function toggleMute(eventId: string) {
  const supabase = await db();
  const uid = (await supabase.auth.getUser()).data.user!.id;
  const { data } = await supabase.from("notification_preferences").select("muted_events").eq("user_id", uid).single();
  const list: string[] = data?.muted_events ?? [];
  await supabase.from("notification_preferences").update({ muted_events: list.includes(eventId) ? list.filter((x) => x !== eventId) : [...list, eventId] }).eq("user_id", uid);
  redirect(`/events/${eventId}?msg=Reminder+setting+saved.`);
}
