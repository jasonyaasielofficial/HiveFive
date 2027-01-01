import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BellOff,
  Bookmark,
  CalendarPlus,
  Clock,
  ExternalLink,
  FileText,
  MapPin,
  Paperclip,
  Users,
} from "lucide-react";
import { db, getUser } from "@/lib/supabase";
import { getEventById, getEventStatus, today, when } from "@/lib/events";
import { toggleMute } from "../../notifications/actions";
import { attach, bookmark } from "../../extra-actions";
import LinkifiedText from "../../linkified-text";
import EventStatusBadge from "../status-badge";
import EventStatusManager from "../status-manager";
import {
  addEventMember,
  changeEvent,
  inviteEventMember,
  register,
  sendImmediateReminder,
  sendImmediateReminderToSelected,
} from "../actions";

export const maxDuration = 300;

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const [{ id }, { msg }, supabase, user] = await Promise.all([params, searchParams, db(), getUser()]);
  const uid = user!.id;

  const [e, { data: admin }, logs, people, regs, eventInvites, counts, mark, files, statusHistory] = await Promise.all([
    getEventById(id),
    supabase.rpc("is_admin"),
    supabase.from("activity_logs").select("*").eq("entity_id", id).order("created_at", { ascending: false }),
    supabase.from("member_directory").select("id,full_name"),
    supabase.from("event_registrations").select("user_id").eq("event_id", id).eq("status", "registered"),
    supabase.from("event_audiences").select("value").eq("event_id", id).eq("kind", "user"),
    supabase.rpc("registration_counts"),
    supabase.from("event_bookmarks").select("event_id").eq("event_id", id).eq("user_id", uid),
    supabase.from("event_attachments").select("*").eq("event_id", id),
    supabase
      .from("event_status_history")
      .select("id,previous_status,new_status,changed_by,changed_at,remarks")
      .eq("event_id", id)
      .order("changed_at", { ascending: false })
      .limit(50),
  ]);
  if (!e) notFound();
  if (statusHistory.error) throw new Error(`Could not load event status history: ${statusHistory.error.message}`);

  let reminderMembers: { id: string; full_name: string }[] = [];
  if (admin && e.project_id) {
    const { data: projectMembers, error: projectMembersError } = await supabase
      .from("project_members")
      .select("user_id")
      .eq("project_id", e.project_id)
      .eq("status", "active");
    if (projectMembersError) throw new Error(`Could not load project members: ${projectMembersError.message}`);

    const memberIds = (projectMembers ?? []).map((member) => member.user_id);
    if (memberIds.length) {
      const { data: members, error: membersError } = await supabase
        .from("profiles")
        .select("id,full_name")
        .in("id", memberIds)
        .eq("status", "active")
        .order("full_name");
      if (membersError) throw new Error(`Could not load active project members: ${membersError.message}`);
      reminderMembers = members ?? [];
    }
  }

  const left = e.start_date
    ? Math.round((Date.parse((e.deadline_type && e.end_date) || e.start_date) - Date.parse(today())) / 86400000)
    : -1;
  const deadlineUrgency =
    e.deadline_type && e.start_date
      ? left < 0
        ? {
            label: `Overdue · ${Math.abs(left)} day${Math.abs(left) === 1 ? "" : "s"}`,
            style: "bg-red-600 text-white",
          }
        : left === 0
          ? { label: "Due today", style: "bg-red-500/15 text-red-700 dark:text-red-300" }
          : left < 3
            ? { label: `Urgent · ${left} day${left === 1 ? "" : "s"} left`, style: "bg-orange-500/15 text-orange-700 dark:text-orange-300" }
            : left < 7
              ? { label: `Coming up · ${left} days left`, style: "bg-sky-500/15 text-sky-700 dark:text-sky-300" }
              : { label: `${left} days left`, style: "bg-[var(--card-muted)] text-[var(--muted)]" }
      : null;
  const eventCountdown = !e.deadline_type && e.start_date && left >= 0 ? (left === 0 ? "Today" : `${left} days left`) : null;

  const count = (counts.data as { event_id: string; n: number }[] | null)?.find((c) => c.event_id === id)?.n ?? 0;
  const registrationProgress = e.registration_limit && e.registration_limit > 0
    ? Math.min(100, Math.round((count / e.registration_limit) * 100))
    : null;
  const joined = regs.data?.some((r) => r.user_id === uid);
  const registeredIds = new Set((regs.data ?? []).map((r) => r.user_id));
  const invitedIds = new Set((eventInvites.data ?? []).map((invite) => invite.value).filter((userId) => !registeredIds.has(userId)));
  const inviteChoices = (people.data ?? []).filter((person) => !registeredIds.has(person.id) && !invitedIds.has(person.id));
  const addChoices = (people.data ?? []).filter((person) => !registeredIds.has(person.id));

  const links = await Promise.all(
    (files.data ?? []).map(async (f) => ({
      ...f,
      url: (await supabase.storage.from("attachments").createSignedUrl(f.file_path, 3600, { download: f.file_name })).data
        ?.signedUrl,
    }))
  );
  const marked = !!mark.data?.length;
  const changed = (a: Record<string, unknown> | null, b: Record<string, unknown> | null) =>
    a && b ? Object.keys(b).filter((k) => k !== "updated_at" && a[k] !== b[k]).join(", ") : "";
  const canManage = admin || (e.created_by === uid && e.status !== "archived");
  const trackedStatus = getEventStatus(e);

  const actionBtn = (label: string, action: "published" | "cancelled" | "archived" | "delete", danger = false) => (
    <form action={changeEvent.bind(null, id, action)}>
      <button className={danger ? "hf-btn-danger" : "hf-btn-secondary"}>{label}</button>
    </form>
  );

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/events" className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--muted)] hover:text-[var(--fg)]">
          <ArrowLeft size={15} />
          All events
        </Link>
      </div>

      {msg && (
        <p role="status" className="rounded-xl border border-[var(--line)] bg-[var(--card)] px-4 py-3 text-sm font-medium">
          {msg}
        </p>
      )}

      <div className="hf-card overflow-hidden">
        {e.banner_url && <img src={e.banner_url} alt="" className="max-h-72 w-full object-cover" />}

        <div className="space-y-5 p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--card-muted)] px-3 py-1 text-xs font-semibold">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: e.event_categories.color }} />
              {e.event_categories.name}
            </span>
            {e.projects && (
              <span className="rounded-full border border-[var(--line)] px-3 py-1 text-xs font-medium text-[var(--muted)]">
                {e.projects.name}
              </span>
            )}
            <EventStatusBadge status={trackedStatus} event={e} />
            {e.status !== "published" && (
              <span className="rounded-full bg-[var(--soft)] px-3 py-1 text-xs font-semibold capitalize text-[var(--soft-fg)]">
                {e.status}
              </span>
            )}
            {(deadlineUrgency || eventCountdown) && (
              <span
                className={`ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                  deadlineUrgency?.style ?? "bg-[var(--soft)] text-[var(--soft-fg)]"
                }`}
              >
                {deadlineUrgency && <Clock size={12} aria-hidden="true" />}
                {deadlineUrgency?.label ?? eventCountdown}
              </span>
            )}
          </div>

          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{e.title}</h1>

          {trackedStatus === "completed" && (
            <p role="status" className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
              This event has been completed.
            </p>
          )}
          {trackedStatus === "submitted" && (
            <p role="status" className="rounded-xl border border-violet-500/35 bg-violet-500/10 px-4 py-3 text-sm font-semibold text-violet-700 dark:text-violet-300">
              Submission completed successfully.
            </p>
          )}
          {trackedStatus === "cancelled" && (
            <p role="status" className="rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-700 dark:text-red-300">
              This event has been cancelled.
            </p>
          )}
          {trackedStatus === "postponed" && (
            <p role="status" className="rounded-xl border border-orange-500/35 bg-orange-500/10 px-4 py-3 text-sm font-semibold text-orange-700 dark:text-orange-300">
              This event has been postponed. Check the updated schedule.
            </p>
          )}

          <div className="grid gap-3 rounded-xl bg-[var(--card-muted)] p-4 text-sm sm:grid-cols-2">
            <div className="flex items-start gap-2.5">
              <Clock size={17} className="mt-0.5 shrink-0 text-[var(--accent)]" />
              <div>
                <p className="text-xs font-medium text-[var(--muted)]">Date & time</p>
                <p className="font-semibold">{when(e)}</p>
              </div>
            </div>
            {e.venue && (
              <div className="flex items-start gap-2.5">
                <MapPin size={17} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                <div>
                  <p className="text-xs font-medium text-[var(--muted)]">Venue</p>
                  <p className="font-semibold">{e.venue}</p>
                </div>
              </div>
            )}
            <div className="flex items-start gap-2.5">
              <Users size={17} className="mt-0.5 shrink-0 text-[var(--accent)]" />
              <div>
                <p className="text-xs font-medium text-[var(--muted)]">Organizer</p>
                <p className="font-semibold">{e.organizer || "Not specified"}</p>
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-[var(--muted)]">Project</p>
              <p className="mt-1 font-semibold">{e.projects?.name ?? "Independent event"}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-[var(--muted)]">Current status</p>
              <p className="mt-1"><EventStatusBadge status={trackedStatus} event={e} /></p>
            </div>
            <div>
              <p className="text-xs font-medium text-[var(--muted)]">Last updated</p>
              <p className="mt-1 font-semibold">
                {new Date(e.status_updated_at || e.updated_at).toLocaleString("en-GB", { timeZone: "Asia/Colombo" })}
              </p>
            </div>
          </div>

          {(trackedStatus === "submitted" || trackedStatus === "completed") &&
            (e.submitted_at || e.submission_reference || e.submission_note || e.submission_remarks) && (
              <section className="rounded-xl border border-violet-500/25 bg-violet-500/5 p-4">
                <h2 className="font-semibold text-violet-800 dark:text-violet-200">Submission information</h2>
                <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                  {e.submitted_at && <div><dt className="text-xs text-[var(--muted)]">Submission date</dt><dd>{e.submitted_at}</dd></div>}
                  {e.submission_reference && <div><dt className="text-xs text-[var(--muted)]">Reference</dt><dd>{e.submission_reference}</dd></div>}
                  {e.submission_note && <div className="sm:col-span-2"><dt className="text-xs text-[var(--muted)]">Confirmation</dt><dd className="whitespace-pre-wrap">{e.submission_note}</dd></div>}
                  {e.submission_remarks && <div className="sm:col-span-2"><dt className="text-xs text-[var(--muted)]">Remarks</dt><dd className="whitespace-pre-wrap">{e.submission_remarks}</dd></div>}
                </dl>
              </section>
          )}
          {trackedStatus === "completed" && (e.completed_at || e.completion_remarks || e.outcome || e.evidence_url) && (
            <section className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4">
              <h2 className="font-semibold text-emerald-800 dark:text-emerald-200">Completion information</h2>
              <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                {e.completed_at && <div><dt className="text-xs text-[var(--muted)]">Completion date</dt><dd>{e.completed_at}</dd></div>}
                {e.outcome && <div><dt className="text-xs text-[var(--muted)]">Result or outcome</dt><dd className="whitespace-pre-wrap">{e.outcome}</dd></div>}
                {e.completion_remarks && <div className="sm:col-span-2"><dt className="text-xs text-[var(--muted)]">Final remarks</dt><dd className="whitespace-pre-wrap">{e.completion_remarks}</dd></div>}
                {e.evidence_url && <div className="sm:col-span-2"><dt className="text-xs text-[var(--muted)]">Evidence</dt><dd><a className="text-[var(--accent)] underline" href={e.evidence_url} target="_blank" rel="noreferrer">{e.evidence_url}</a></dd></div>}
              </dl>
            </section>
          )}

          <p className="whitespace-pre-wrap text-[15px] leading-relaxed">
            {e.description ? <LinkifiedText text={e.description} /> : <span className="text-[var(--muted)]">No description provided.</span>}
          </p>

          <div className="flex flex-wrap items-center gap-2.5 border-t border-[var(--line)] pt-4">
            {e.requires_registration && e.status === "published" && !["cancelled", "completed"].includes(trackedStatus) && (
              <form action={register.bind(null, id, joined ? "cancelled" : "registered")}>
                <button className={joined ? "hf-btn-secondary" : "hf-btn-primary"}>
                  {joined ? "Cancel registration" : "Register me"}
                </button>
              </form>
            )}
            <form action={bookmark.bind(null, id, !marked)}>
              <button className="hf-btn-secondary">
                <Bookmark size={15} className={marked ? "fill-[var(--accent)] text-[var(--accent)]" : ""} />
                {marked ? "Bookmarked" : "Bookmark"}
              </button>
            </form>
            {e.start_date && (
              <a href={`/events/ics?id=${id}`} className="hf-btn-secondary">
                <CalendarPlus size={15} />
                Add to calendar
              </a>
            )}
            {e.registration_url && (
              <a href={e.registration_url} target="_blank" rel="noreferrer" className="hf-btn-secondary">
                <ExternalLink size={15} />
                External registration
              </a>
            )}
            {e.reference_url && (
              <a href={e.reference_url} target="_blank" rel="noreferrer" className="hf-btn-secondary">
                <ExternalLink size={15} />
                More info
              </a>
            )}
            <form action={toggleMute.bind(null, id)}>
              <button className="hf-btn-secondary" title="Toggle reminders">
                <BellOff size={15} />
                Toggle reminders
              </button>
            </form>
          </div>

          {e.requires_registration && e.status === "published" && !["cancelled", "completed"].includes(trackedStatus) && (
            <div className="space-y-2">
              <p className="text-sm text-[var(--muted)]">
                <span className="font-semibold tabular-nums text-[var(--fg)]">{count}</span> registered
                {e.registration_limit && ` of ${e.registration_limit} places`}
              </p>
              {registrationProgress !== null && (
                <div
                  role="progressbar"
                  aria-label="Event registration"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={registrationProgress}
                  className="h-2 overflow-hidden rounded-full bg-[var(--card-muted)]"
                >
                  <div
                    className="hf-progress-fill h-full rounded-full bg-[var(--accent)]"
                    style={{ width: `${registrationProgress}%` }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {admin && <EventStatusManager eventId={id} currentStatus={trackedStatus} />}

      {(links.length > 0 || admin || e.created_by === uid) && (
        <section className="hf-card space-y-4 p-5 sm:p-6">
          <h2 className="font-display flex items-center gap-2 text-lg font-bold">
            <Paperclip size={18} className="text-[var(--accent)]" />
            Attachments
          </h2>
          {links.length > 0 ? (
            <ul className="space-y-2">
              {links.map((f) => (
                <li key={f.id}>
                  <a
                    className="inline-flex items-center gap-2 rounded-lg border border-[var(--line)] px-3 py-2 text-sm font-medium transition hover:bg-[var(--card-muted)]"
                    href={f.url}
                  >
                    <FileText size={15} className="text-[var(--accent)]" />
                    {f.file_name}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex items-start gap-3 rounded-xl border border-dashed border-[var(--line)] p-4">
              <FileText size={17} className="mt-0.5 shrink-0 text-[var(--muted)]" />
              <div>
                <p className="text-sm font-medium">No attachments yet</p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  {admin || e.created_by === uid
                    ? "Add a schedule or supporting document for attendees."
                    : "The organizer has not shared any files."}
                </p>
              </div>
            </div>
          )}
          {(admin || e.created_by === uid) && (
            <form action={attach.bind(null, id)} className="flex flex-col gap-2.5 border-t border-[var(--line)] pt-4 sm:flex-row sm:items-center">
              <input type="file" name="file" required aria-label="Attachment" className="text-sm" />
              <button className="hf-btn-secondary shrink-0">Attach file (up to 4 MB)</button>
            </form>
          )}
        </section>
      )}

      {(admin || e.created_by === uid) && !!regs.data?.length && (
        <details className="hf-card p-5 sm:p-6">
          <summary className="font-display cursor-pointer text-lg font-bold">
            Participants ({regs.data.length})
          </summary>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {regs.data.map((r) => (
              <li key={r.user_id} className="rounded-lg bg-[var(--card-muted)] px-3 py-2 text-sm font-medium">
                {people.data?.find((p) => p.id === r.user_id)?.full_name || "Unnamed member"}
              </li>
            ))}
          </ul>
        </details>
      )}

      {admin && e.status === "published" && (
        <section className="hf-card space-y-4 p-5 sm:p-6">
          <div>
            <h2 className="font-display text-lg font-bold">Manage event members</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Invited members receive a notification and can register themselves. Directly added members are registered immediately.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <form action={inviteEventMember.bind(null, id)} className="space-y-2">
              <label className="block space-y-1.5 text-sm font-medium">
                <span>Invite a member</span>
                <select name="user" className="hf-input" required defaultValue="">
                  <option value="" disabled>Choose a member</option>
                  {inviteChoices.map((person) => (
                    <option key={person.id} value={person.id}>{person.full_name || "Unnamed member"}</option>
                  ))}
                </select>
              </label>
              <button type="submit" className="hf-btn-secondary" disabled={!inviteChoices.length}>Send invite</button>
            </form>
            <form action={addEventMember.bind(null, id)} className="space-y-2">
              <label className="block space-y-1.5 text-sm font-medium">
                <span>Add directly as an attendee</span>
                <select name="user" className="hf-input" required defaultValue="">
                  <option value="" disabled>Choose a member</option>
                  {addChoices.map((person) => (
                    <option key={person.id} value={person.id}>{person.full_name || "Unnamed member"}</option>
                  ))}
                </select>
              </label>
              <button type="submit" className="hf-btn-primary" disabled={!addChoices.length}>Add attendee</button>
            </form>
          </div>
          {invitedIds.size > 0 && (
            <div className="border-t border-[var(--line)] pt-3">
              <h3 className="text-sm font-semibold">Invited members</h3>
              <ul className="mt-2 flex flex-wrap gap-2 text-sm">
                {[...invitedIds].map((userId) => (
                  <li key={userId} className="rounded-full bg-[var(--card-muted)] px-3 py-1">
                    {people.data?.find((person) => person.id === userId)?.full_name || "Unnamed member"}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {canManage && (
        <section className="hf-card space-y-3 p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold">Manage event</h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link href={`/events/${id}/edit`} className="hf-btn-secondary">
              Edit event
            </Link>
            {e.status === "published" ? actionBtn("Cancel event", "cancelled") : actionBtn("Publish", "published")}
            {admin && e.status !== "archived" && actionBtn("Archive", "archived")}
            {admin && !e.project_id && e.status === "published" && e.date_precision === "exact" && e.start_date && left >= 0 && (
              <form action={sendImmediateReminder.bind(null, id)}>
                <button className="hf-btn-primary">Remind now</button>
              </form>
            )}
            <details className="inline-block">
              <summary className="hf-btn-danger list-none">Delete</summary>
              <div className="mt-2">{actionBtn("Yes, delete permanently", "delete", true)}</div>
            </details>
          </div>
          {admin && e.status === "published" && e.date_precision === "exact" && e.start_date && left >= 0 && e.project_id && (
            <div className="border-t border-[var(--line)] pt-4">
              {reminderMembers.length ? (
                <form action={sendImmediateReminderToSelected.bind(null, id)} className="space-y-3">
                  <fieldset>
                    <legend className="text-sm font-semibold">Send reminder to selected project members</legend>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      Select only people who still need the reminder.
                    </p>
                    <div className="mt-2 grid max-h-56 gap-2 overflow-y-auto rounded-xl border border-[var(--line)] p-3 sm:grid-cols-2">
                      {reminderMembers.map((member) => (
                        <label key={member.id} className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            name="recipients"
                            value={member.id}
                            className="h-4 w-4 accent-[var(--accent)]"
                          />
                          <span>{member.full_name || "Unnamed member"}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div className="flex flex-wrap gap-2">
                    <button type="submit" className="hf-btn-primary">Send to selected</button>
                    <button
                      type="submit"
                      formAction={sendImmediateReminder.bind(null, id)}
                      className="hf-btn-secondary"
                    >
                      Send to everyone
                    </button>
                  </div>
                </form>
              ) : (
                <p className="text-sm text-[var(--muted)]">There are no active project members to select.</p>
              )}
            </div>
          )}
        </section>
      )}

      {!!statusHistory.data?.length && (
        <section className="hf-card space-y-3 p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold">Event status history</h2>
          <ol className="relative space-y-4 border-l border-[var(--line)] pl-4">
            {statusHistory.data.map((item) => (
              <li key={item.id} className="relative text-sm">
                <span aria-hidden="true" className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-[var(--accent)] ring-4 ring-[var(--card)]" />
                <div className="flex flex-wrap items-center gap-2">
                  {item.previous_status && (
                    <>
                      <EventStatusBadge status={item.previous_status} />
                      <span aria-hidden="true" className="text-[var(--muted)]">→</span>
                    </>
                  )}
                  <EventStatusBadge status={item.new_status} />
                </div>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {people.data?.find((person) => person.id === item.changed_by)?.full_name || (item.changed_by ? "An administrator" : "System")}
                  {" · "}
                  {new Date(item.changed_at).toLocaleString("en-GB", { timeZone: "Asia/Colombo" })}
                </p>
                {item.remarks && <p className="mt-1 whitespace-pre-wrap text-sm">{item.remarks}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}

      {!!logs.data?.length && (
        <section className="hf-card space-y-3 p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold">History</h2>
          <ul className="divide-y divide-[var(--line)] text-sm">
            {logs.data.map((l) => (
              <li key={l.id} className="py-2 first:pt-0 last:pb-0 text-[var(--muted)]">
                <span className="font-medium text-[var(--fg)]">
                  {people.data?.find((p) => p.id === l.actor_id)?.full_name || (l.actor_id ? "A member" : "Calendar import")}
                </span>{" "}
                {l.action} {changed(l.old_data, l.new_data)} ·{" "}
                <span className="text-xs">{new Date(l.created_at).toLocaleString("en-GB", { timeZone: "Asia/Colombo" })}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
