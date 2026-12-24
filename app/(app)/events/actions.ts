"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";

export async function saveEvent(id: string | null, form: FormData) {
  const supabase = await db();
  const uid = (await supabase.auth.getUser()).data.user!.id;
  const get = (k: string) => String(form.get(k) ?? "").trim() || null;
  const fail = (m: string): never => redirect(`/events/${id ? `${id}/edit` : "new"}?msg=${encodeURIComponent(m)}`);
  const keys = ["title","description","project_id","start_date","end_date","start_time","end_time","venue","organizer","registration_url","reference_url","banner_url","deadline_type"];
  const row: Record<string, unknown> = Object.fromEntries(keys.map((k) => [k, get(k)]));
  row.category_id = Number(get("category_id"));
  row.requires_registration = !!get("requires_registration");
  row.registration_limit = Number(get("registration_limit")) || null;
  const [title, start, end] = [get("title"), get("start_date"), get("end_date")];
  if (!title || title.length > 200) fail("Enter a title of up to 200 characters.");
  if (!row.category_id) fail("Choose a category.");
  if (!id && !start) fail("Choose a start date.");
  if (end && (!start || end < start)) fail("The end date can’t be before the start date.");
  if (start && start === end && get("end_time") && get("start_time")! > get("end_time")!) fail("The end time can’t be before the start time.");
  for (const k of ["registration_url","reference_url","banner_url"])
    if (get(k) && !/^https?:\/\//.test(get(k)!)) fail("Links must start with http:// or https://");
  if (start) { row.date_precision = "exact"; row.end_date = end ?? start; }

  const res = id ? await supabase.from("events").update(row).eq("id", id).select("id")
    : await supabase.from("events").insert({ ...row, created_by: uid }).select("id");
  if (res.error || !res.data.length) fail(res.error?.message ?? "You don’t have permission to edit this event.");
  const eid = res.data![0].id as string;

  const { data: admin } = await supabase.rpc("is_admin");
  const del = await supabase.from("event_audiences").delete().eq("event_id", eid).in("kind", admin ? ["batch","everyone"] : ["batch"]);
  const rows = [];
  if (get("batch")) rows.push({ event_id: eid, kind: "batch", value: get("batch") });
  if (admin && get("everyone")) rows.push({ event_id: eid, kind: "everyone", value: "" });
  const add = rows.length ? await supabase.from("event_audiences").insert(rows) : null;
  if (del.error || add?.error) redirect(`/events/${eid}?msg=Event+saved,+but+the+audience+wasn’t+updated.`);
  redirect(`/events/${eid}?msg=Event+saved.`);
}

export async function changeEvent(id: string, action: "published" | "cancelled" | "archived" | "delete") {
  const table = (await db()).from("events");
  const res = action === "delete" ? await table.delete().eq("id", id).select("id") : await table.update({ status: action }).eq("id", id).select("id");
  if (res.error || !res.data.length) redirect(`/events/${id}?msg=That+action+isn’t+allowed.`);
  redirect(action === "delete" ? "/events" : `/events/${id}?msg=Event+updated.`);
}

export async function register(id: string, status: "registered" | "cancelled") {
  const supabase = await db();
  const uid = (await supabase.auth.getUser()).data.user!.id;
  const { error } = await supabase.from("event_registrations").upsert({ event_id: id, user_id: uid, status });
  redirect(`/events/${id}?msg=${encodeURIComponent(error?.message ?? (status === "registered" ? "You’re registered." : "Registration cancelled."))}`);
}
