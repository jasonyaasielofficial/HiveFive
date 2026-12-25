"use server";
import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, getUser } from "@/lib/supabase";

export async function markRead(id: string | null, link: string | null) {
  let q = (await db()).from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
  if (id) q = q.eq("id", id);
  await q;
  revalidatePath("/", "layout");
  redirect(link ?? "/notifications");
}

export async function markNotificationRead(id: string) {
  const [supabase, user] = await Promise.all([db(), getUser()]);
  if (!user) return;
  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id)
    .is("read_at", null);
  revalidatePath("/", "layout");
}

export async function deleteNotification(id: string) {
  const [supabase, user] = await Promise.all([db(), getUser()]);
  if (!user) return;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

  if (url && serviceRoleKey) {
    const admin = createClient(url, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    await admin.from("notifications").delete().eq("id", id).eq("user_id", user.id);
  } else {
    await supabase.from("notifications").delete().eq("id", id).eq("user_id", user.id);
  }

  revalidatePath("/", "layout");
}

export async function respondToInvite(
  projectId: string,
  notificationId: string,
  accept: boolean,
  redirectTo: string
) {
  const [supabase, user] = await Promise.all([db(), getUser()]);
  if (!user) return;

  if (accept) {
    await supabase
      .from("project_members")
      .update({ status: "active" })
      .eq("project_id", projectId)
      .eq("user_id", user.id)
      .eq("status", "invited");
    await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", notificationId)
      .eq("user_id", user.id);
  } else {
    await supabase
      .from("project_members")
      .delete()
      .eq("project_id", projectId)
      .eq("user_id", user.id);
    await deleteNotification(notificationId);
  }

  revalidatePath("/", "layout");
  redirect(`${redirectTo}?msg=${encodeURIComponent(accept ? "Invitation accepted." : "Invitation declined.")}`);
}

export async function savePreferences(form: FormData) {
  const supabase = await db();
  const uid = (await supabase.auth.getUser()).data.user!.id;
  const { error } = await supabase
    .from("notification_preferences")
    .update({
      email_reminders: form.has("email_reminders"),
      project_updates: form.has("project_updates"),
      announcements: form.has("announcements"),
      reminder_days: form.getAll("days").map(Number),
    })
    .eq("user_id", uid);
  redirect(`/settings?msg=${encodeURIComponent(error?.message ?? "Saved.")}`);
}

export async function toggleMute(eventId: string) {
  const supabase = await db();
  const uid = (await supabase.auth.getUser()).data.user!.id;
  const { data } = await supabase.from("notification_preferences").select("muted_events").eq("user_id", uid).single();
  const list: string[] = data?.muted_events ?? [];
  await supabase
    .from("notification_preferences")
    .update({ muted_events: list.includes(eventId) ? list.filter((x) => x !== eventId) : [...list, eventId] })
    .eq("user_id", uid);
  redirect(`/events/${eventId}?msg=Reminder+setting+saved.`);
}
