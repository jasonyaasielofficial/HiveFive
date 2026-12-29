"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";

async function ctx() {
  const s = await db();
  return { s, uid: (await s.auth.getUser()).data.user!.id };
}
const done = (path: string, error?: { message: string } | null) => {
  revalidatePath("/", "layout");
  redirect(`${path}?msg=${encodeURIComponent(error?.message ?? "Saved.")}`);
};
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function announce(f: FormData) {
  const { s, uid } = await ctx();
  const projectId = text(f, "project_id") || null;
  const rawRedirect = text(f, "redirect_to");
  const back = rawRedirect.startsWith("/") ? rawRedirect : "/announcements";
  done(back, (await s.from("announcements").insert({ title: text(f, "title"), body: text(f, "body"), author_id: uid, project_id: projectId })).error);
}
export async function deleteAnnouncement(id: string, redirectTo = "/announcements") {
  const { s } = await ctx();
  const back = redirectTo.startsWith("/") ? redirectTo : "/announcements";
  done(back, (await s.from("announcements").delete().eq("id", id)).error);
}
export async function task(id: string | null, act: "add" | "done" | "delete", f: FormData) {
  const { s } = await ctx();
  const t = s.from("personal_tasks");
  const due = text(f, "due");
  const res = act === "add" ? await t.insert({ title: text(f, "title"), due_at: due ? `${due}:00+05:30` : null })
    : act === "done" ? await t.update({ done: true }).eq("id", id) : await t.delete().eq("id", id);
  done("/tasks", res.error);
}
export async function bookmark(eventId: string, on: boolean) {
  const { s, uid } = await ctx();
  const t = s.from("event_bookmarks");
  const res = on ? await t.upsert({ event_id: eventId, user_id: uid }, { ignoreDuplicates: true }) : await t.delete().eq("event_id", eventId).eq("user_id", uid);
  done(`/events/${eventId}`, res.error);
}
export async function attach(eventId: string, f: FormData) {
  const { s } = await ctx();
  const file = f.get("file") as File;
  const path = `${eventId}/${crypto.randomUUID()}`;
  const up = await s.storage.from("attachments").upload(path, file, { contentType: file.type });
  if (up.error) done(`/events/${eventId}`, up.error);
  done(`/events/${eventId}`, (await s.from("event_attachments").insert({ event_id: eventId, file_path: path, file_name: file.name })).error);
}
export async function saveProfile(f: FormData) {
  const { s, uid } = await ctx();
  const row: Record<string, string | null> = { full_name: text(f, "full_name"), phone: text(f, "phone") || null, batch: text(f, "batch") || null };
  const file = f.get("avatar") as File;
  if (file?.size) {
    const path = `${uid}/${crypto.randomUUID()}`;
    const up = await s.storage.from("avatars").upload(path, file, { contentType: file.type });
    if (up.error) done("/profile", up.error);
    row.avatar_url = s.storage.from("avatars").getPublicUrl(path).data.publicUrl;
  }
  done("/profile", (await s.from("profiles").update(row).eq("id", uid)).error);
}
export async function setRole(target: string, f: FormData) {
  const { s } = await ctx();
  done("/admin", (await s.rpc("set_role", { target, new_role: text(f, "role") })).error);
}
export async function setStatus(target: string, status: string) {
  const { s } = await ctx();
  done("/admin", (await s.rpc("set_account_status", { target, new_status: status })).error);
}
export async function retry(id: string) {
  const { s } = await ctx();
  done("/admin", (await s.rpc("retry_log", { l_id: id })).error);
}
