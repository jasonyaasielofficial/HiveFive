"use server";
import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sendTransactionalEmail } from "@/lib/email";
import { db } from "@/lib/supabase";

const escapeHtml = (value: string) => value.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`);
const emailFailureMessage = (error: unknown) =>
  (error instanceof Error ? error.message : String(error))
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email address]")
    .replace(/[\r\n]+/g, " ")
    .slice(0, 180);
const formatEventTime = (value: string | null) => {
  if (!value) return "";
  const [hour, minute] = value.slice(0, 5).split(":").map(Number);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return "";
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
};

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

export async function sendImmediateReminder(id: string) {
  const path = `/events/${encodeURIComponent(id)}`;
  const finish = (message: string): never => redirect(`${path}?msg=${encodeURIComponent(message)}`);
  const supabase = await db();
  const { data: isAdmin, error: permissionError } = await supabase.rpc("is_admin");
  if (permissionError || !isAdmin) return finish("Only admins can send event reminders.");

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  const brevoApiKey = process.env.BREVO_API_KEY;
  const emailFrom = process.env.EMAIL_FROM;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!url || !serviceRoleKey || !brevoApiKey || !emailFrom || !siteUrl) {
    return finish("Immediate reminders are unavailable because server email settings are incomplete.");
  }

  const adminDb = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: event, error: eventError } = await adminDb
    .from("events")
    .select("title,description,start_date,end_date,start_time,end_time,deadline_type,venue,status,date_precision")
    .eq("id", id)
    .maybeSingle();
  if (eventError) return finish("Could not load this event.");
  if (!event) return finish("Event not found.");

  const dueDate = event.deadline_type && event.end_date ? event.end_date : event.start_date;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(new Date());
  if (event.status !== "published" || event.date_precision !== "exact" || !dueDate || dueDate < today) {
    return finish("Only upcoming published events with an exact date can send reminders.");
  }

  const { data: recipientIds, error: recipientsError } = await adminDb.rpc("reminder_recipients", { e_id: id });
  if (recipientsError) return finish("Could not determine eligible reminder recipients.");
  if (!recipientIds || recipientIds.length === 0) return finish("No eligible recipients. Check the event audience and email reminder preferences.");

  const { data: recipients, error: profilesError } = await adminDb
    .from("profiles")
    .select("email")
    .in("id", recipientIds);
  if (profilesError) return finish("Could not load recipient email addresses.");
  if (!recipients || recipients.length === 0) return finish("No eligible recipients have an email address.");

  const dueTime = event.deadline_type ? event.end_time ?? event.start_time : event.start_time;
  const time = formatEventTime(dueTime);
  const daysLeft = Math.round((Date.parse(`${dueDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000);
  const left = daysLeft === 0 ? "Today" : daysLeft === 1 ? "1 day left" : `${daysLeft} days left`;
  const link = `${siteUrl}/events/${id}`;
  const html = `<h2 style="color:#2b1d45">HiveFive</h2><h3>${escapeHtml(event.title)}</h3><p><b>${dueDate}${time ? ` at ${time}` : ""} (Sri Lanka time). ${left}.</b></p>
<p>${escapeHtml(event.description ?? "")}</p>${event.venue ? `<p>Venue: ${escapeHtml(event.venue)}</p>` : ""}
<p><a href="${escapeHtml(link)}" style="background:#fbbf24;color:#000;padding:10px 18px;border-radius:8px">View event</a></p><p>${escapeHtml(link)}</p>`;

  let sent = 0;
  let failed = 0;
  const failureDetails = new Set<string>();
  for (const recipient of recipients) {
    try {
        await sendTransactionalEmail({
          to: recipient.email,
          subject: `HiveFive: ${event.title} (${left})`,
          html,
      });
        sent++;
    } catch (error) {
      failed++;
      failureDetails.add(emailFailureMessage(error));
      console.error("Immediate event reminder request failed", { eventId: id, error });
    }
    await new Promise((resolve) => setTimeout(resolve, 550));
  }

  if (failed) {
    const details = [...failureDetails].slice(0, 2).join(" | ");
    return finish(`Sent ${sent} of ${recipients.length} reminders; ${failed} failed. ${details}`);
  }
  return finish(`Sent an immediate reminder to ${sent} recipient${sent === 1 ? "" : "s"}.`);
}

export async function register(id: string, status: "registered" | "cancelled") {
  const supabase = await db();
  const uid = (await supabase.auth.getUser()).data.user!.id;
  const { error } = await supabase.from("event_registrations").upsert({ event_id: id, user_id: uid, status });
  redirect(`/events/${id}?msg=${encodeURIComponent(error?.message ?? (status === "registered" ? "You’re registered." : "Registration cancelled."))}`);
}

const eventMemberResult = (id: string, message: string): never =>
  redirect(`/events/${encodeURIComponent(id)}?msg=${encodeURIComponent(message)}`);

async function eventMemberContext(id: string, form: FormData) {
  const userId = String(form.get("user") ?? "").trim();
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(userId)) {
    eventMemberResult(id, "Choose an existing member.");
  }

  const supabase = await db();
  const { data: admin, error: permissionError } = await supabase.rpc("is_admin");
  if (permissionError) eventMemberResult(id, `Could not verify administrator access: ${permissionError.message}`);
  if (!admin) eventMemberResult(id, "Only admins can manage event members.");

  const [{ data: event, error: eventError }, { data: member, error: memberError }] = await Promise.all([
    supabase.from("events").select("status").eq("id", id).maybeSingle(),
    supabase.from("profiles").select("status").eq("id", userId).maybeSingle(),
  ]);
  if (eventError) eventMemberResult(id, `Could not load event: ${eventError.message}`);
  if (!event) eventMemberResult(id, "Event not found.");
  if (event?.status !== "published") eventMemberResult(id, "Members can only be managed for published events.");
  if (memberError) eventMemberResult(id, `Could not load member: ${memberError.message}`);
  if (member?.status !== "active") eventMemberResult(id, "Choose an active member.");

  return { supabase, userId };
}

export async function inviteEventMember(id: string, form: FormData) {
  const { supabase, userId } = await eventMemberContext(id, form);
  const { error } = await supabase.from("event_audiences").insert({ event_id: id, kind: "user", value: userId });
  if (error) {
    eventMemberResult(
      id,
      error.code === "23505" ? "That member has already been invited." : `Could not invite member: ${error.message}`,
    );
  }
  revalidatePath(`/events/${id}`);
  eventMemberResult(id, "Invitation sent to the member’s HiveFive notifications.");
}

export async function addEventMember(id: string, form: FormData) {
  const { supabase, userId } = await eventMemberContext(id, form);
  const { error } = await supabase
    .from("event_registrations")
    .upsert({ event_id: id, user_id: userId, status: "registered" }, { onConflict: "event_id,user_id" });
  if (error) {
    eventMemberResult(
      id,
      error.message.includes("This event is full") ? "The event is full." : `Could not add member: ${error.message}`,
    );
  }
  revalidatePath(`/events/${id}`);
  eventMemberResult(id, "Member added as an event attendee.");
}
