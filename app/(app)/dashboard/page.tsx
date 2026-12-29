import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Bell,
  Calendar,
  CalendarClock,
  Check,
  CheckCheck,
  Clock,
  FolderKanban,
  Plus,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { db, getUser } from "@/lib/supabase";
import { deleteNotification, markNotificationRead, markRead, respondToInvite } from "../notifications/actions";
import LinkifiedText from "../linkified-text";
import HomeAnnouncements from "./home-announcements";

type Ev = {
  id: string;
  title: string;
  description: string | null;
  start_date: string;
  end_date: string | null;
  start_time: string | null;
  deadline_type: string | null;
  project_id: string | null;
  created_by: string | null;
  event_categories: { name: string; color: string };
  projects: { name: string } | null;
};

function formatRelative(iso: string) {
  const diffSec = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  if (diffSec < 60) return "Just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function getUrgency(daysLeft: number) {
  if (daysLeft < 0)
    return { label: "Overdue", badge: "bg-red-600 text-white", bar: "bg-red-600 w-full", hex: "bg-red-600 text-white" };
  if (daysLeft === 0)
    return { label: "Due today", badge: "bg-red-500/15 text-red-500", bar: "bg-red-500 w-11/12", hex: "bg-red-600 text-white" };
  if (daysLeft === 1)
    return { label: "Urgent · 1d left", badge: "bg-orange-500/15 text-orange-500", bar: "bg-orange-500 w-4/5", hex: "bg-orange-500 text-white" };
  if (daysLeft === 2)
    return { label: "Important · 2d left", badge: "bg-[var(--soft)] text-[var(--soft-fg)]", bar: "bg-[var(--accent)] w-3/5", hex: "bg-[var(--accent)] text-[var(--accent-fg)]" };
  if (daysLeft <= 7)
    return { label: `Upcoming · ${daysLeft}d left`, badge: "bg-blue-500/15 text-blue-500", bar: "bg-blue-500 w-2/5", hex: "bg-blue-500/20 text-blue-500" };
  return { label: `Normal · ${daysLeft}d left`, badge: "bg-[var(--card-muted)] text-[var(--muted)]", bar: "bg-[var(--muted)]/40 w-1/5", hex: "bg-[var(--card-muted)] text-[var(--fg)]" };
}

export default async function Dashboard() {
  const [supabase, user] = await Promise.all([db(), getUser()]);
  const uid = user!.id;
  const now = new Date();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(now);
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Colombo" }).format(now));
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Colombo",
  }).format(now);

  const [me, ev, mem, invitedMem, allMembers, reg, note, ann, logs, people] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", uid).single(),
    supabase
      .from("events")
      .select("*, event_categories(name,color), projects(name)")
      .eq("status", "published")
      .eq("date_precision", "exact")
      .or(`end_date.gte.${today},and(end_date.is.null,start_date.gte.${today})`)
      .order("start_date"),
    supabase.from("project_members").select("project_id, status, projects(name)").eq("user_id", uid).eq("status", "active"),
    supabase.from("project_members").select("project_id").eq("user_id", uid).eq("status", "invited"),
    supabase.from("project_members").select("project_id").eq("status", "active"),
    supabase.from("event_registrations").select("event_id").eq("user_id", uid).eq("status", "registered"),
    supabase.from("notifications").select("id,type,message,link,created_at,read_at").order("created_at", { ascending: false }).limit(5),
    supabase.from("announcements").select("id,title,body,created_at,author_id,project_id,projects(name)").order("created_at", { ascending: false }).limit(10),
    supabase.from("activity_logs").select("id,action,entity_id,actor_id,created_at").order("created_at", { ascending: false }).limit(5),
    supabase.from("member_directory").select("id,full_name"),
  ]);

  let annRows = (ann.data ?? []) as unknown as {
    id: string;
    title: string;
    body: string;
    created_at: string;
    author_id: string | null;
    project_id?: string | null;
    projects?: { name: string } | null;
  }[];

  if (ann.error) {
    const fallbackAnn = await supabase
      .from("announcements")
      .select("id,title,body,created_at,author_id")
      .order("created_at", { ascending: false })
      .limit(10);
    if (!fallbackAnn.error) {
      annRows = fallbackAnn.data ?? [];
    } else {
      return (
        <div className="hf-card p-6" role="alert">
          <p className="font-semibold text-red-500">Couldn’t load your dashboard. Refresh to try again.</p>
        </div>
      );
    }
  }

  if (ev.error || mem.error || reg.error || note.error) {
    return (
      <div className="hf-card p-6" role="alert">
        <p className="font-semibold text-red-500">Couldn’t load your dashboard. Refresh to try again.</p>
      </div>
    );
  }

  const firstName = (me.data?.full_name || "").split(" ")[0] || "there";
  const invitedIds = new Set((invitedMem.data ?? []).map((m) => m.project_id));
  const events = ev.data as unknown as Ev[];
  const projects = mem.data as unknown as { project_id: string; status: string; projects: { name: string } }[];
  const days = (d: string) => Math.round((Date.parse(d) - Date.parse(today)) / 86400000);
  const due = (e: Ev) => days((e.deadline_type && e.end_date) || e.start_date);
  const status = (e: Ev) =>
    reg.data.some((r) => r.event_id === e.id)
      ? "Registered"
      : projects.some((p) => p.project_id === e.project_id)
        ? "Your project"
        : e.created_by === uid
          ? "Created by you"
          : "";

  const mine = events.filter(status);
  const deadlines = events
    .filter((e) => e.deadline_type && (Boolean(status(e)) || e.event_categories.name === "Examinations"))
    .sort((a, b) => due(a) - due(b));

  const stats = [
    { label: "Upcoming Events", value: events.length, sub: "Published schedule", icon: Calendar },
    { label: "My Events", value: mine.length, sub: "Registered or yours", icon: Sparkles },
    { label: "My Deadlines", value: mine.filter((e) => e.deadline_type).length, sub: "Active submissions", icon: Clock },
    { label: "Events This Week", value: events.filter((e) => days(e.start_date) <= 6).length, sub: "Next 7 days", icon: CalendarClock },
    { label: "My Projects", value: projects.length, sub: "Active memberships", icon: FolderKanban },
  ];

  const homeAnnouncements = annRows.map((a) => ({
    id: a.id,
    title: a.title,
    body: a.body,
    created_at: a.created_at,
    author_name: people.data?.find((p) => p.id === a.author_id)?.full_name || "HiveFive Team",
    project_id: a.project_id ?? null,
    project_name: a.projects?.name ?? null,
  }));

  return (
    <div className="space-y-6 sm:space-y-7">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[var(--muted)]">{formattedDate}</p>
          <h1 className="font-display mt-0.5 text-2xl font-bold tracking-tight sm:text-3xl">
            {greeting}, {firstName}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Everything happening. Everyone connected.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/events/new" className="hf-btn-primary">
            <Plus size={16} />
            Create Event
          </Link>
          <Link href="/events" className="hf-btn-secondary">
            Browse Events
          </Link>
          <Link href="/calendar" className="hf-btn-secondary">
            Calendar
          </Link>
        </div>
      </header>

      <section aria-label="Overview statistics" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map(({ label, value, sub, icon: Icon }) => (
          <div key={label} className="hf-card flex flex-col justify-between p-4 hover:border-[var(--accent)]/40">
            <div className="flex items-center justify-between gap-2 text-[var(--muted)]">
              <span className="truncate text-xs font-medium">{label}</span>
              <span className="rounded-md bg-[var(--soft)] p-1.5 text-[var(--accent)]">
                <Icon size={14} />
              </span>
            </div>
            <div className="mt-2.5">
              <p className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{value}</p>
              <p className="mt-0.5 text-[11px] text-[var(--muted)]">{sub}</p>
            </div>
          </div>
        ))}
      </section>

      <HomeAnnouncements announcements={homeAnnouncements} uid={uid} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          {/* Deadline Tracker */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Upcoming Deadlines</h2>
              <Link href="/events?show=deadlines" className="text-xs font-medium text-[var(--accent)] hover:underline">
                View all
              </Link>
            </div>
            {deadlines.length ? (
              <ul className="space-y-2.5">
                {deadlines.slice(0, 5).map((e) => {
                  const n = due(e);
                  const urg = getUrgency(n);
                  const deadlineDate = (e.deadline_type && e.end_date) || e.start_date;
                  return (
                    <li key={e.id}>
                      <Link
                        href={`/events/${e.id}`}
                        className="hf-card group block space-y-2.5 p-4 hover:border-[var(--accent)]/50"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--card-muted)] px-2 py-0.5 text-[11px] font-medium">
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: e.event_categories.color }}
                                />
                                {e.event_categories.name}
                              </span>
                              {e.projects?.name && (
                                <span className="rounded-full border border-[var(--line)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted)]">
                                  {e.projects.name}
                                </span>
                              )}
                            </div>
                            <p className="font-semibold group-hover:text-[var(--accent)]">{e.title}</p>
                            <p className="text-xs text-[var(--muted)]">
                              Start: {e.start_date} · Deadline: <strong className="text-[var(--fg)]">{deadlineDate}</strong>
                            </p>
                          </div>
                          <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${urg.badge}`}>
                            {urg.label}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--card-muted)]">
                          <div className={`h-full rounded-full ${urg.bar}`} />
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="hf-card p-6 text-center text-sm text-[var(--muted)]">
                No upcoming deadlines. You’re all caught up!
              </div>
            )}
          </section>

          {/* Upcoming Events */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Upcoming Events</h2>
              <Link href="/events" className="text-xs font-medium text-[var(--accent)] hover:underline">
                Browse all
              </Link>
            </div>
            {events.length ? (
              <ul className="space-y-2.5">
                {events.slice(0, 6).map((e) => {
                  const n = due(e);
                  const urg = getUrgency(n);
                  const badge = status(e);
                  return (
                    <li key={e.id}>
                      <Link
                        href={`/events/${e.id}`}
                        className="hf-card group flex items-start gap-3.5 p-3.5 hover:border-[var(--accent)]/50 sm:p-4"
                      >
                        <span
                          className={`hex grid h-11 w-13 shrink-0 place-items-center text-xs font-bold ${urg.hex}`}
                        >
                          {n <= 0 ? (e.deadline_type ? "Today" : "Now") : `${n}d`}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold group-hover:text-[var(--accent)]">{e.title}</p>
                            {badge && (
                              <span className="rounded-full bg-[var(--soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--soft-fg)]">
                                {badge}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[var(--muted)]">
                            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--fg)]/80">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: e.event_categories.color }}
                              />
                              {e.event_categories.name}
                            </span>
                            <span>•</span>
                            <span>
                              {e.start_date}
                              {e.end_date && e.end_date !== e.start_date && ` → ${e.end_date}`}
                              {e.start_time && ` · ${e.start_time.slice(0, 5)}`}
                            </span>
                          </p>
                          {e.description && (
                            <p className="mt-1 line-clamp-2 text-xs text-[var(--muted)]">{e.description}</p>
                          )}
                        </div>
                        <ArrowRight
                          size={15}
                          className="mt-1 shrink-0 text-[var(--muted)] opacity-0 transition group-hover:opacity-100"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="hf-card p-6 text-center text-sm text-[var(--muted)]">No upcoming events scheduled yet.</div>
            )}
          </section>
        </div>

        <aside className="min-w-0 space-y-6">
          {/* My Projects */}
          <section className="hf-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold">My Projects</h2>
              <Link href="/projects" className="text-xs font-medium text-[var(--accent)] hover:underline">
                Manage
              </Link>
            </div>
            {projects.length ? (
              <ul className="mt-3 space-y-2.5">
                {projects.map((p) => {
                  const memberCount = allMembers.data?.filter((m) => m.project_id === p.project_id).length ?? 0;
                  const projEvents = events.filter((e) => e.project_id === p.project_id);
                  const projDeadlines = projEvents.filter((e) => e.deadline_type).length;
                  const nextEv = projEvents[0];
                  return (
                    <li key={p.project_id}>
                      <Link
                        href={`/projects/${p.project_id}`}
                        className="block rounded-lg border border-[var(--line)] bg-[var(--card-muted)]/40 p-3 transition hover:border-[var(--accent)]/50"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex min-w-0 items-center gap-2 font-semibold">
                            <FolderKanban size={15} className="shrink-0 text-[var(--accent)]" />
                            <span className="truncate">{p.projects.name}</span>
                          </span>
                          <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold capitalize text-emerald-600 dark:text-emerald-400">
                            {p.status}
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--muted)]">
                          <span className="inline-flex items-center gap-1">
                            <Users size={12} />
                            {memberCount} {memberCount === 1 ? "member" : "members"}
                          </span>
                          <span>
                            {projDeadlines} {projDeadlines === 1 ? "deadline" : "deadlines"}
                          </span>
                        </div>
                        {nextEv && (
                          <p className="mt-1 truncate text-xs text-[var(--muted)]">
                            Next: <span className="text-[var(--fg)]">{nextEv.title}</span> ({nextEv.start_date})
                          </p>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-[var(--muted)]">
                You haven’t joined a project yet.{" "}
                <Link href="/projects" className="font-medium text-[var(--fg)] underline">
                  Explore projects
                </Link>
              </p>
            )}
          </section>

          {/* Recent Notifications */}
          <section className="hf-card p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display flex items-center gap-2 text-base font-bold">
                <Bell size={16} className="text-[var(--accent)]" />
                Notifications
              </h2>
              <div className="flex items-center gap-2">
                {!!note.data.some((n) => !n.read_at) && (
                  <form action={markRead.bind(null, null, "/dashboard")}>
                    <button
                      type="submit"
                      title="Mark all as read"
                      className="inline-flex items-center gap-1 text-xs text-[var(--muted)] hover:text-[var(--fg)]"
                    >
                      <CheckCheck size={13} />
                      Mark all
                    </button>
                  </form>
                )}
                <Link href="/notifications" className="text-xs font-medium text-[var(--accent)] hover:underline">
                  View all
                </Link>
              </div>
            </div>
            {note.data.length ? (
              <ul className="mt-3 divide-y divide-[var(--line)]">
                {note.data.map((n) => {
                  const matchedAnn = n.type === "announcement" ? annRows.find((a) => a.title === n.message) : undefined;
                  const isRead = !!n.read_at;
                  const inviteProjectId =
                    n.type === "membership" && n.link?.startsWith("/projects/")
                      ? n.link.replace("/projects/", "")
                      : null;
                  const isPendingInvite = !!(inviteProjectId && invitedIds.has(inviteProjectId));
                  return (
                    <li key={n.id} className="space-y-2 py-3 first:pt-0 last:pb-0">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded bg-[var(--card-muted)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                            {n.type}
                          </span>
                          <span className="text-[11px] text-[var(--muted)]">{formatRelative(n.created_at)}</span>
                        </div>
                        <p className={`text-sm ${isRead ? "text-[var(--muted)]" : "font-semibold"}`}>{n.message}</p>
                        {matchedAnn?.body && (
                          <p className="line-clamp-2 whitespace-pre-wrap text-xs text-[var(--muted)]">
                            <LinkifiedText text={matchedAnn.body} />
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {isPendingInvite && inviteProjectId ? (
                          <>
                            <form action={respondToInvite.bind(null, inviteProjectId, n.id, true, "/dashboard")}>
                              <button type="submit" className="hf-btn-primary py-1 text-xs">
                                <Check size={12} />
                                Accept invite
                              </button>
                            </form>
                            <form action={respondToInvite.bind(null, inviteProjectId, n.id, false, "/dashboard")}>
                              <button type="submit" className="hf-btn-danger py-1 text-xs">
                                <Trash2 size={12} />
                                Decline
                              </button>
                            </form>
                          </>
                        ) : (
                          <>
                            <form action={markNotificationRead.bind(null, n.id)}>
                              <button
                                type="submit"
                                disabled={isRead}
                                className={`hf-btn-secondary py-1 text-xs ${isRead ? "cursor-default opacity-60" : ""}`}
                              >
                                <Check size={12} className={isRead ? "text-emerald-500" : ""} />
                                {isRead ? "Read" : "Mark read"}
                              </button>
                            </form>
                            <form action={deleteNotification.bind(null, n.id)}>
                              <button
                                type="submit"
                                className="hf-btn-danger py-1 text-xs"
                                aria-label={`Delete notification ${n.message}`}
                              >
                                <Trash2 size={12} />
                                Delete
                              </button>
                            </form>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-[var(--muted)]">No notifications yet.</p>
            )}
          </section>

          {/* Recent Activity */}
          <section className="hf-card p-5">
            <h2 className="font-display flex items-center gap-2 text-base font-bold">
              <Activity size={16} className="text-[var(--accent)]" />
              Recent Activity
            </h2>
            {logs.data?.length ? (
              <ul className="mt-3 divide-y divide-[var(--line)] text-xs">
                {logs.data.map((l) => {
                  const actor =
                    people.data?.find((p) => p.id === l.actor_id)?.full_name ||
                    (l.actor_id ? "A member" : "Calendar import");
                  return (
                    <li key={l.id} className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0">
                      <span className="truncate text-[var(--muted)]">
                        <strong className="text-[var(--fg)]">{actor}</strong> {l.action}
                      </span>
                      <span className="shrink-0 text-[11px] text-[var(--muted)]">{formatRelative(l.created_at)}</span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-[var(--muted)]">No recent activity.</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
