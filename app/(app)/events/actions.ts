"use server";
import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { buildEventReminderEmail, sendTransactionalEmail } from "@/lib/email";
import { today, type EventStatus } from "@/lib/events";
import { db } from "@/lib/supabase";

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

type ManagedEventStatus = Exclude<EventStatus, "ongoing">;

const statusResult = (id: string, message: string): never =>
  redirect(`/events/${encodeURIComponent(id)}?msg=${encodeURIComponent(message)}`);

const isCalendarDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const timestamp = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
};

const moveDate = (date: string, offset: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + offset * 86400000).toISOString().slice(0, 10);

export async function changeTrackedEventStatus(id: string, status: ManagedEventStatus, form: FormData) {
  if (!["upcoming", "submitted", "completed", "cancelled", "postponed"].includes(status)) {
    return statusResult(id, "Choose a valid event status.");
  }

  const supabase = await db();
  const { data: admin, error: permissionError } = await supabase.rpc("is_admin");
  if (permissionError) statusResult(id, "Could not verify administrator access.");
  if (!admin) statusResult(id, "Only administrators can change official event status.");

  const { data: event, error: eventError } = await supabase
    .from("events")
    .select("id,start_date,end_date")
    .eq("id", id)
    .maybeSingle();
  if (eventError) return statusResult(id, `Could not load event: ${eventError.message}`);
  if (!event) return statusResult(id, "Event not found.");

  const value = (key: string, limit: number) => {
    const field = form.get(key);
    if (typeof field !== "string") return "";
    const trimmed = field.trim();
    if (trimmed.length > limit) statusResult(id, "Status details exceed the allowed length.");
    return trimmed;
  };
  const newDate = value("new_date", 10);
  const submittedDate = value("submission_date", 10);
  const completedDate = value("completion_date", 10);
  if (status === "postponed" && newDate && !isCalendarDate(newDate)) {
    statusResult(id, "Enter a valid new event date.");
  }
  if (status === "submitted" && submittedDate && !isCalendarDate(submittedDate)) {
    statusResult(id, "Enter a valid submission date.");
  }
  if (status === "completed" && completedDate && !isCalendarDate(completedDate)) {
    statusResult(id, "Enter a valid completion date.");
  }

  const row: Record<string, string | null> = {
    event_status: status,
    status_remarks: value("remarks", 2000) || null,
  };

  if (status === "postponed" && newDate) {
    const duration =
      event.start_date && event.end_date
        ? Math.max(0, Math.round((Date.parse(`${event.end_date}T00:00:00Z`) - Date.parse(`${event.start_date}T00:00:00Z`)) / 86400000))
        : 0;
    row.start_date = newDate;
    row.end_date = moveDate(newDate, duration);
    row.date_precision = "exact";
    row.date_label = null;
    row.approx_month = null;
  }

  if (status === "submitted") {
    row.submitted_at = submittedDate || today();
    row.submission_reference = value("submission_reference", 500) || null;
    row.submission_note = value("submission_note", 2000) || null;
    row.submission_remarks = value("submission_remarks", 2000) || null;
    row.status_remarks ||= row.submission_remarks || row.submission_note;
  }

  if (status === "completed") {
    row.completed_at = completedDate || today();
    row.completion_remarks = value("completion_remarks", 2000) || null;
    row.outcome = value("outcome", 2000) || null;
    const evidenceUrl = value("evidence_url", 2000);
    if (evidenceUrl && !/^https?:\/\//i.test(evidenceUrl)) {
      statusResult(id, "Evidence links must start with http:// or https://.");
    }
    row.evidence_url = evidenceUrl || null;
    row.status_remarks ||= row.completion_remarks || row.outcome;
  }

  const { data, error } = await supabase.from("events").update(row).eq("id", id).select("id").maybeSingle();
  if (error) statusResult(id, `Could not update event status: ${error.message}`);
  if (!data) statusResult(id, "The event status was not changed.");

  revalidatePath("/", "layout");
  statusResult(id, "Event status updated.");
}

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

export async function sendImmediateReminder(id: string, _form: FormData) {
  return sendImmediateReminderForRecipients(id, null);
}

export async function sendImmediateReminderToSelected(id: string, form: FormData) {
  return sendImmediateReminderForRecipients(
    id,
    form.getAll("recipients").map((value) => String(value).trim()),
  );
}

async function sendImmediateReminderForRecipients(id: string, selectedRecipientIds: string[] | null) {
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
    .select("title,description,start_date,end_date,start_time,end_time,deadline_type,venue,status,event_status,date_precision,project_id")
    .eq("id", id)
    .maybeSingle();
  if (eventError) return finish("Could not load this event.");
  if (!event) return finish("Event not found.");

  const dueDate = event.deadline_type && event.end_date ? event.end_date : event.start_date;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(new Date());
  if (event.status !== "published" || ["cancelled", "completed"].includes(event.event_status)
      || event.date_precision !== "exact" || !dueDate || dueDate < today) {
    return finish("Only upcoming published events with an exact date can send reminders.");
  }

  let projectName: string | null = null;
  if (event.project_id) {
    const { data: project, error: projectError } = await adminDb
      .from("projects")
      .select("name")
      .eq("id", event.project_id)
      .maybeSingle();
    if (projectError) return finish("Could not load project details.");
    projectName = project?.name ?? null;
  }

  const { data: eligibleRecipientIds, error: recipientsError } = await adminDb.rpc("reminder_recipients", { e_id: id });
  if (recipientsError) return finish("Could not determine eligible reminder recipients.");

  const recipientIds = new Set<string>(eligibleRecipientIds ?? []);
  const activeProjectMemberIds = new Set<string>();
  if (event.project_id) {
    const { data: projectMembers, error: projectMembersError } = await adminDb
      .from("project_members")
      .select("user_id")
      .eq("project_id", event.project_id)
      .eq("status", "active");
    if (projectMembersError) return finish("Could not load active project members.");

    const projectMemberIds = (projectMembers ?? []).map((member) => member.user_id);
    if (projectMemberIds.length) {
      const { data: activeMembers, error: activeMembersError } = await adminDb
        .from("profiles")
        .select("id")
        .in("id", projectMemberIds)
        .eq("status", "active");
      if (activeMembersError) return finish("Could not load active project member profiles.");
      activeMembers?.forEach((member) => {
        activeProjectMemberIds.add(member.id);
        recipientIds.add(member.id);
      });
    }
  }

  if (selectedRecipientIds !== null) {
    if (!event.project_id) return finish("Selected reminders are only available for project events.");
    const selectedIds = [...new Set(selectedRecipientIds)];
    if (!selectedIds.length) return finish("Select at least one project member.");
    if (selectedIds.some((userId) =>
      !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(userId) || !activeProjectMemberIds.has(userId)
    )) {
      return finish("Select only active members assigned to this project.");
    }
    recipientIds.clear();
    selectedIds.forEach((userId) => recipientIds.add(userId));
  }

  if (!recipientIds.size) {
    return finish(
      event.project_id
        ? "No active project members or eligible event recipients were found."
        : "No eligible event recipients were found.",
    );
  }

  const { data: recipients, error: profilesError } = await adminDb
    .from("profiles")
    .select("email")
    .in("id", [...recipientIds])
    .eq("status", "active");
  if (profilesError) return finish("Could not load recipient email addresses.");
  if (!recipients || recipients.length === 0) return finish("No eligible recipients have an email address.");

  const dueTime = event.deadline_type ? event.end_time ?? event.start_time : event.start_time;
  const time = formatEventTime(dueTime);
  const daysLeft = Math.round((Date.parse(`${dueDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000);
  const left = daysLeft === 0 ? "Today" : daysLeft === 1 ? "1 day left" : `${daysLeft} days left`;
  const link = `${siteUrl}/events/${id}`;
  const html = buildEventReminderEmail({
    title: event.title,
    description: event.description,
    dueDate,
    time,
    daysLeft: left,
    project: projectName,
    venue: event.venue,
    eventUrl: link,
  });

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
