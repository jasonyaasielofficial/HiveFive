import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Bell,
  Calendar,
  CalendarClock,
  Check,
  CheckCheck,
  CheckSquare,
  Clock,
  FolderKanban,
  Plus,
  Sparkles,
  Ticket,
  Trash2,
  Users,
} from "lucide-react";
import { db, getUser } from "@/lib/supabase";
import { eventStatusLabels, getEventStatus, type EventStatus } from "@/lib/events";
import { deleteNotification, markNotificationRead, markRead, respondToInvite } from "../notifications/actions";
import EventStatusBadge from "../events/status-badge";
import LinkifiedText from "../linkified-text";
import HomeAnnouncements from "./home-announcements";
import HoneycombHero from "./honeycomb-hero";
import { AnimatedNumber, KineticText, LiveCountdown } from "./kinetic";

type Ev = {
  id: string;
  title: string;
  description: string | null;
  start_date: string;
  end_date: string | null;
  start_time: string | null;
  end_time: string | null;
  deadline_type: string | null;
  event_status: EventStatus;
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

function getUrgency(daysLeft: number, eventStatus?: EventStatus) {
  if (eventStatus === "submitted")
    return {
      label: "Submitted",
      badge: "bg-[var(--card-muted)] text-[var(--muted)]",
      bar: "bg-[var(--muted)]/40 w-1/5",
      hex: "bg-[var(--card-muted)] text-[var(--fg)]",
    };
  if (daysLeft < 0)
    return {
      label: `Overdue · ${Math.abs(daysLeft)}d`,
      badge: "bg-red-600 text-white",
      bar: "bg-red-600 w-full",
      hex: "bg-red-600 text-white",
    };
  if (daysLeft === 0)
    return {
      label: "Due today",
      badge: "bg-red-500/15 text-red-700 dark:text-red-300",
      bar: "bg-red-500 w-11/12",
      hex: "bg-red-600 text-white",
    };
  if (daysLeft < 3)
    return {
      label: `Urgent · ${daysLeft}d left`,
      badge: "bg-orange-500/15 text-orange-700 dark:text-orange-300",
      bar: "bg-orange-500 w-4/5",
      hex: "bg-orange-500 text-white",
    };
  if (daysLeft < 7)
    return {
      label: `Coming up · ${daysLeft}d left`,
      badge: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
      bar: "bg-sky-500 w-2/5",
      hex: "bg-sky-500/20 text-sky-700 dark:text-sky-300",
    };
  return {
    label: `Normal · ${daysLeft}d left`,
    badge: "bg-[var(--card-muted)] text-[var(--muted)]",
    bar: "bg-[var(--muted)]/40 w-1/5",
    hex: "bg-[var(--card-muted)] text-[var(--fg)]",
  };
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

  const [me, ev, trackingEvents, statusChanges, mem, invitedMem, allMembers, reg, note, unreadNotes, openTasks, ann, logs, people] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", uid).single(),
    supabase
      .from("events")
      .select("*, event_categories(name,color), projects(name)")
      .eq("status", "published")
      .eq("date_precision", "exact")
      .or(
        `end_date.gte.${today},and(end_date.is.null,start_date.gte.${today}),and(deadline_type.not.is.null,end_date.lt.${today}),and(deadline_type.not.is.null,end_date.is.null,start_date.lt.${today})`,
      )
      .order("start_date"),
    supabase
      .from("events")
      .select("id,title,event_status,start_date,end_date,start_time,end_time")
      .eq("status", "published"),
    supabase
      .from("event_status_history")
      .select("id,event_id,previous_status,new_status,changed_by,changed_at,remarks")
      .order("changed_at", { ascending: false })
      .limit(5),
    supabase.from("project_members").select("project_id, status, projects(name)").eq("user_id", uid).eq("status", "active"),
    supabase.from("project_members").select("project_id").eq("user_id", uid).eq("status", "invited"),
    supabase.from("project_members").select("project_id").eq("status", "active"),
    supabase.from("event_registrations").select("event_id").eq("user_id", uid).eq("status", "registered"),
    supabase.from("notifications").select("id,type,message,link,created_at,read_at").order("created_at", { ascending: false }).limit(5),
    supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
    supabase.from("personal_tasks").select("id", { count: "exact", head: true }).eq("done", false),
    supabase.from("announcements").select("id,title,body,created_at,author_id,project_id,projects(name)").order("created_at", { ascending: false }).limit(10),
    supabase.from("activity_logs").select("id,action,entity_id,actor_id,created_at").order("created_at", { ascending: false }).limit(6),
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

  if (ev.error || trackingEvents.error || statusChanges.error || mem.error || reg.error || note.error) {
    return (
      <div className="hf-card p-6" role="alert">
        <p className="font-semibold text-red-500">Couldn’t load your dashboard. Refresh to try again.</p>
      </div>
    );
  }

  const firstName = (me.data?.full_name || "").split(" ")[0] || "there";
  const invitedIds = new Set((invitedMem.data ?? []).map((m) => m.project_id));
  const events = (ev.data as unknown as Ev[]).filter(
    (event) => !["cancelled", "completed"].includes(getEventStatus(event)),
  );
  const trackedEvents = (trackingEvents.data ?? []) as unknown as {
    id: string;
    title: string;
    event_status: EventStatus;
    start_date: string | null;
    end_date: string | null;
    start_time: string | null;
    end_time: string | null;
  }[];
  const trackedStatusCounts = Object.fromEntries(
    (Object.keys(eventStatusLabels) as EventStatus[]).map((status) => [
      status,
      trackedEvents.filter((event) => getEventStatus(event) === status).length,
    ]),
  ) as Record<EventStatus, number>;
  const trackedEventNames = new Map(trackedEvents.map((event) => [event.id, event.title]));
  const projects = mem.data as unknown as { project_id: string; status: string; projects: { name: string } }[];
  const days = (d: string) => Math.round((Date.parse(d) - Date.parse(today)) / 86400000);
  const due = (e: Ev) => days((e.deadline_type && e.end_date) || e.start_date);
  const upcomingEvents = events.filter((e) => days(e.end_date || e.start_date) >= 0);
  const status = (e: Ev) =>
    reg.data.some((r) => r.event_id === e.id)
      ? "Registered"
      : projects.some((p) => p.project_id === e.project_id)
        ? "Your project"
        : e.created_by === uid
          ? "Created by you"
          : "";

  const deadlines = events
    .filter(
      (e) =>
        getEventStatus(e) !== "submitted" &&
        e.deadline_type &&
        (Boolean(status(e)) || e.event_categories.name === "Examinations"),
    )
    .sort((a, b) => due(a) - due(b));

  const nearestDeadline = deadlines[0] ?? null;
  const nearestDeadlineDate = nearestDeadline
    ? (nearestDeadline.deadline_type && nearestDeadline.end_date) || nearestDeadline.start_date
    : null;
  const nearestDeadlineIso = nearestDeadlineDate
    ? `${nearestDeadlineDate}T${nearestDeadline?.start_time ? nearestDeadline.start_time.slice(0, 8) : "23:59:59"}+05:30`
    : null;
  const featuredEvent = upcomingEvents[0] ?? null;

  const smallKpis = [
    { label: "Notifications", value: unreadNotes.count ?? 0, sub: "Unread alerts", href: "/notifications", icon: Bell },
    { label: "Registered Events", value: reg.data.length, sub: "Confirmed seats", href: "/registrations", icon: Ticket },
    { label: "Active Projects", value: projects.length, sub: "Team workspaces", href: "/projects", icon: FolderKanban },
    { label: "Tasks Remaining", value: openTasks.count ?? 0, sub: "Personal checklist", href: "/tasks", icon: CheckSquare },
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
    <div className="space-y-6">
      {/* BENTO ROW 1: Large Hero Card + 4 Small KPI Cards */}
      <section aria-label="Workspace overview" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* LARGE HERO CARD */}
        <div className="hf-card hf-honeycomb-shimmer relative min-w-0 overflow-hidden p-5 sm:p-7 lg:col-span-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[var(--accent)]/12 blur-3xl"
          />
          <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1 space-y-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/25 bg-[var(--soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--soft-fg)]">
                  <Sparkles size={11} />
                  {formattedDate}
                </span>
                <h1 className="font-display mt-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
                  {greeting}, {firstName}
                </h1>
                <p className="mt-1 text-sm text-[var(--muted)] sm:text-[15px]">
                  <KineticText text="Everything happening. Everyone connected." accentWord="connected." />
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
                  <Calendar size={15} />
                  Calendar
                </Link>
              </div>

              {/* Nearest Deadline & Important Event Strip */}
              <div className="grid gap-2.5 border-t border-[var(--line)] pt-4 sm:grid-cols-2">
                {nearestDeadline && nearestDeadlineIso ? (
                  <Link
                    href={`/events/${nearestDeadline.id}`}
                    className="group min-w-0 rounded-xl border border-[var(--line)] bg-[var(--card-muted)]/55 p-3 transition hover:border-[var(--accent)]/50"
                  >
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      <Clock size={12} className="shrink-0 text-[var(--accent)]" />
                      Nearest Deadline
                    </p>
                    <p className="mt-1 truncate text-sm font-semibold group-hover:text-[var(--accent)]">
                      {nearestDeadline.title}
                    </p>
                    <div className="mt-2">
                      <LiveCountdown targetIso={nearestDeadlineIso} />
                    </div>
                  </Link>
                ) : (
                  <div className="min-w-0 rounded-xl border border-[var(--line)] bg-[var(--card-muted)]/40 p-3">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      <Clock size={12} className="shrink-0 text-[var(--accent)]" />
                      Nearest Deadline
                    </p>
                    <p className="mt-1.5 text-sm font-medium text-[var(--muted)]">All caught up — no active deadlines.</p>
                  </div>
                )}

                {featuredEvent ? (
                  <Link
                    href={`/events/${featuredEvent.id}`}
                    className="group min-w-0 rounded-xl border border-[var(--line)] bg-[var(--card-muted)]/55 p-3 transition hover:border-[var(--accent)]/50"
                  >
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                      <CalendarClock size={12} className="shrink-0 text-[var(--accent-2)]" />
                      Next Upcoming Event
                    </p>
                    <p className="mt-1 truncate text-sm font-semibold group-hover:text-[var(--accent)]">
                      {featuredEvent.title}
                    </p>
                    <EventStatusBadge status={getEventStatus(featuredEvent)} event={featuredEvent} className="mt-1" />
                    <p className="mt-1.5 truncate text-xs text-[var(--muted)]">
                      {featuredEvent.start_date}
                      {featuredEvent.start_time && ` · ${featuredEvent.start_time.slice(0, 5)}`}
                      {featuredEvent.projects?.name && ` · ${featuredEvent.projects.name}`}
                    </p>
                  </Link>
                ) : (
                  <div className="min-w-0 rounded-xl border border-[var(--line)] bg-[var(--card-muted)]/40 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">Next Event</p>
                    <p className="mt-1.5 text-sm font-medium text-[var(--muted)]">No upcoming events scheduled.</p>
                  </div>
                )}
              </div>
            </div>

            {/* 3D Honeycomb Hero */}
            <HoneycombHero />
          </div>
        </div>

        {/* 4 SMALL KPI BENTO CARDS */}
        <div className="grid min-w-0 grid-cols-2 gap-3 lg:col-span-4">
          {smallKpis.map(({ label, value, sub, href, icon: Icon }, i) => (
            <Link
              key={label}
              href={href}
              style={{ animationDelay: `${i * 60}ms` }}
              className="hf-card hf-fade-up group flex min-w-0 flex-col justify-between p-4 hover:-translate-y-0.5 hover:border-[var(--accent)]/50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-medium text-[var(--muted)]">{label}</span>
                <span className="shrink-0 rounded-lg bg-[var(--soft)] p-1.5 text-[var(--accent)] transition-transform group-hover:scale-110">
                  <Icon size={14} />
                </span>
              </div>
              <div className="mt-3">
                <p className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                  <AnimatedNumber value={value} />
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[var(--muted)]">{sub}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section aria-label="Event status summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {(["upcoming", "ongoing", "submitted", "completed"] as EventStatus[]).map((status) => (
          <Link
            key={status}
            href={`/events?status=${status}`}
            className="hf-card flex items-center justify-between gap-2 p-4 transition hover:border-[var(--accent)]/50"
          >
            <span className="text-sm font-medium">{eventStatusLabels[status]} Events</span>
            <span className="font-display text-2xl font-bold tabular-nums">{trackedStatusCounts[status]}</span>
          </Link>
        ))}
      </section>

      {/* RECENT ANNOUNCEMENTS */}
      <HomeAnnouncements announcements={homeAnnouncements} uid={uid} />

      {/* BENTO ROW 2: Asymmetric Medium & Timeline Cards */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left 7 columns: Medium Deadlines + Upcoming Activities */}
        <div className="min-w-0 space-y-6 lg:col-span-7">
          {/* My Deadlines (Medium Card) */}
          <section className="hf-card p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="font-display flex items-center gap-2 text-lg font-bold">
                <Clock size={17} className="shrink-0 text-[var(--accent)]" />
                My Deadlines
              </h2>
              <Link href="/events?show=deadlines" className="shrink-0 text-xs font-semibold text-[var(--accent)] hover:underline">
                View all
              </Link>
            </div>
            {deadlines.length ? (
              <ul className="space-y-2.5">
                {deadlines.slice(0, 4).map((e, index) => {
                  const n = due(e);
                  const urg = getUrgency(n);
                  const deadlineDate = (e.deadline_type && e.end_date) || e.start_date;
                  return (
                    <li key={e.id} className="hf-fade-up" style={{ animationDelay: `${index * 55}ms` }}>
                      <Link
                        href={`/events/${e.id}`}
                        className="group block space-y-2.5 rounded-xl border border-[var(--line)] bg-[var(--card-muted)]/35 p-3.5 transition hover:border-[var(--accent)]/50 hover:bg-[var(--card-muted)]/60"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--card)] px-2 py-0.5 text-[11px] font-medium">
                                <span
                                  className="h-2 w-2 shrink-0 rounded-full"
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
                            <p className="break-words font-semibold group-hover:text-[var(--accent)]">{e.title}</p>
                            <EventStatusBadge status={getEventStatus(e)} event={e} />
                            <p className="text-xs text-[var(--muted)]">
                              Due <strong className="text-[var(--fg)]">{deadlineDate}</strong>
                            </p>
                          </div>
                          <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${urg.badge}`}>
                            {urg.label}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--card)]">
                          <div aria-hidden="true" className={`hf-progress-fill h-full rounded-full ${urg.bar}`} />
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="rounded-xl border border-dashed border-[var(--line)] p-6 text-center text-sm text-[var(--muted)]">
                No upcoming deadlines. You’re all caught up!
              </p>
            )}
          </section>

          {/* Upcoming Events / Activities (Medium Card) */}
          <section className="hf-card p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="font-display flex items-center gap-2 text-lg font-bold">
                <CalendarClock size={17} className="shrink-0 text-[var(--accent-2)]" />
                Upcoming Events &amp; Activities
              </h2>
              <Link href="/events" className="shrink-0 text-xs font-semibold text-[var(--accent)] hover:underline">
                Browse all
              </Link>
            </div>
            {upcomingEvents.length ? (
              <ul className="space-y-2.5">
                {upcomingEvents.slice(0, 5).map((e, index) => {
                  const n = due(e);
                  const eventStatus = getEventStatus(e);
                  const urg = getUrgency(e.deadline_type ? n : Math.max(n, 7), eventStatus);
                  const badge = status(e);
                  return (
                    <li key={e.id} className="hf-fade-up" style={{ animationDelay: `${index * 55}ms` }}>
                      <Link
                        href={`/events/${e.id}`}
                        className="group flex items-start gap-3 rounded-xl border border-[var(--line)] bg-[var(--card-muted)]/35 p-3.5 transition hover:border-[var(--accent)]/50 hover:bg-[var(--card-muted)]/60"
                      >
                        <span
                          className={`hex grid h-11 w-13 shrink-0 place-items-center text-xs font-bold ${urg.hex}`}
                        >
                          {eventStatus === "submitted"
                            ? "Sent"
                            : n < 0
                              ? e.deadline_type
                                ? "Overdue"
                                : "Now"
                              : n === 0
                                ? e.deadline_type
                                  ? "Today"
                                  : "Now"
                                : `${n}d`}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="break-words font-semibold group-hover:text-[var(--accent)]">{e.title}</p>
                            {badge && (
                              <span className="rounded-full bg-[var(--soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--soft-fg)]">
                                {badge}
                              </span>
                            )}
                            <EventStatusBadge status={getEventStatus(e)} event={e} />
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
                        </div>
                        <ArrowRight
                          size={15}
                          className="mt-1 shrink-0 text-[var(--muted)] opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="rounded-xl border border-dashed border-[var(--line)] p-6 text-center text-sm text-[var(--muted)]">
                No upcoming events scheduled yet.
              </p>
            )}
          </section>
        </div>

        {/* Right 5 columns: My Projects + Notifications + Event and Project Activity */}
        <aside className="min-w-0 space-y-6 lg:col-span-5">
          {/* My Projects */}
          <section className="hf-card p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display flex items-center gap-2 text-base font-bold">
                <FolderKanban size={16} className="shrink-0 text-[var(--accent)]" />
                My Projects
              </h2>
              <Link href="/projects" className="shrink-0 text-xs font-semibold text-[var(--accent)] hover:underline">
                Manage
              </Link>
            </div>
            {projects.length ? (
              <ul className="mt-3 space-y-2.5">
                {projects.map((p, index) => {
                  const memberCount = allMembers.data?.filter((m) => m.project_id === p.project_id).length ?? 0;
                  const projEvents = upcomingEvents.filter((e) => e.project_id === p.project_id);
                  const projDeadlines = projEvents.filter((e) => e.deadline_type).length;
                  const nextEv = projEvents[0];
                  return (
                    <li key={p.project_id} className="hf-fade-up" style={{ animationDelay: `${index * 55}ms` }}>
                      <Link
                        href={`/projects/${p.project_id}`}
                        className="block rounded-xl border border-[var(--line)] bg-[var(--card-muted)]/40 p-3 transition hover:border-[var(--accent)]/50"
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display flex items-center gap-2 text-base font-bold">
                <Bell size={16} className="shrink-0 text-[var(--accent)]" />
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
                <Link href="/notifications" className="text-xs font-semibold text-[var(--accent)] hover:underline">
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

          <section className="hf-card p-5">
            <h2 className="font-display flex items-center gap-2 text-base font-bold">
              <Calendar size={16} className="shrink-0 text-[var(--accent-2)]" />
              Recent Event Status Changes
            </h2>
            {statusChanges.data?.length ? (
              <ol className="relative mt-4 space-y-3 border-l border-[var(--line)] pl-4 text-xs">
                {statusChanges.data.map((item) => {
                  const previousStatus = item.previous_status as EventStatus | null;
                  const newStatus = item.new_status as EventStatus;
                  const actor =
                    people.data?.find((person) => person.id === item.changed_by)?.full_name ||
                    (item.changed_by ? "An administrator" : "System");
                  return (
                    <li key={item.id} className="relative space-y-1.5">
                      <span aria-hidden="true" className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-[var(--card)] bg-[var(--accent)]" />
                      <Link href={`/events/${item.event_id}`} className="font-semibold hover:text-[var(--accent)] hover:underline">
                        {trackedEventNames.get(item.event_id) || "Event"}
                      </Link>
                      <div className="flex flex-wrap items-center gap-1">
                        {previousStatus && <EventStatusBadge status={previousStatus} className="px-2 py-0 text-[10px]" />}
                        {previousStatus && <span aria-hidden="true">→</span>}
                        <EventStatusBadge status={newStatus} className="px-2 py-0 text-[10px]" />
                      </div>
                      <p className="text-[11px] text-[var(--muted)]">{actor} · {formatRelative(item.changed_at)}</p>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="mt-3 text-sm text-[var(--muted)]">No recent event status changes.</p>
            )}
          </section>

          {/* Project Activity Timeline */}
          <section className="hf-card p-5">
            <h2 className="font-display flex items-center gap-2 text-base font-bold">
              <Activity size={16} className="shrink-0 text-[var(--accent-2)]" />
              Project Activity Timeline
            </h2>
            {logs.data?.length ? (
              <ol className="relative mt-4 space-y-3 border-l border-[var(--line)] pl-4 text-xs">
                {logs.data.map((l) => {
                  const actor =
                    people.data?.find((p) => p.id === l.actor_id)?.full_name ||
                    (l.actor_id ? "A member" : "Calendar import");
                  return (
                    <li key={l.id} className="relative flex items-start justify-between gap-2">
                      <span
                        aria-hidden="true"
                        className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-[var(--card)] bg-[var(--accent)]"
                      />
                      <span className="min-w-0 break-words text-[var(--muted)]">
                        <strong className="text-[var(--fg)]">{actor}</strong> {l.action}
                      </span>
                      <span className="shrink-0 text-[11px] text-[var(--muted)]">{formatRelative(l.created_at)}</span>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="mt-3 text-sm text-[var(--muted)]">No recent activity.</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
