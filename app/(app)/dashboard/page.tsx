import Link from "next/link";
import { ArrowRight, Bell, Calendar, CalendarClock, Check, Clock, FolderKanban, Plus, Sparkles, Trash2 } from "lucide-react";
import { db, getUser } from "@/lib/supabase";
import { deleteNotification, markNotificationRead } from "../notifications/actions";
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
};

export default async function Dashboard() {
  const [supabase, user] = await Promise.all([db(), getUser()]);
  const uid = user!.id;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(new Date());
  const [ev, mem, reg, note, ann] = await Promise.all([
    supabase
      .from("events")
      .select("*, event_categories(name,color)")
      .eq("status", "published")
      .eq("date_precision", "exact")
      .or(`end_date.gte.${today},and(end_date.is.null,start_date.gte.${today})`)
      .order("start_date"),
    supabase.from("project_members").select("project_id, projects(name)").eq("user_id", uid).eq("status", "active"),
    supabase.from("event_registrations").select("event_id").eq("user_id", uid).eq("status", "registered"),
    supabase.from("notifications").select("id,type,message,created_at,read_at").order("created_at", { ascending: false }).limit(5),
    supabase.from("announcements").select("id,title,body,created_at").order("created_at", { ascending: false }).limit(10),
  ]);

  if (ev.error || mem.error || reg.error || note.error || ann.error) {
    return (
      <div className="hf-card p-6" role="alert">
        <p className="font-semibold text-red-600 dark:text-red-400">Couldn’t load your dashboard. Refresh to try again.</p>
      </div>
    );
  }

  const events = ev.data as unknown as Ev[];
  const projects = mem.data as unknown as { project_id: string; projects: { name: string } }[];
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
  const deadlines = events.filter((e) => e.deadline_type && due(e) <= 7).sort((a, b) => due(a) - due(b));

  const stats = [
    { label: "Upcoming events", value: events.length, icon: Calendar },
    { label: "My events", value: mine.length, icon: Sparkles },
    { label: "My deadlines", value: mine.filter((e) => e.deadline_type).length, icon: Clock },
    { label: "This week", value: events.filter((e) => days(e.start_date) <= 6).length, icon: CalendarClock },
    { label: "My projects", value: projects.length, icon: FolderKanban },
  ];

  const renderEventRow = (e: Ev) => {
    const n = due(e);
    const tone =
      n <= 1
        ? "bg-red-600 text-white"
        : n <= 3
          ? "bg-orange-500 text-white"
          : n <= 7
            ? "bg-amber-400 text-black"
            : "bg-[var(--card-muted)] text-[var(--fg)]";
    const badge = status(e);

    return (
      <li key={e.id}>
        <Link
          href={`/events/${e.id}`}
          className="hf-card group flex items-start gap-3.5 p-3.5 transition hover:border-amber-400/60 sm:gap-4 sm:p-4"
        >
          <span className={`hex grid h-12 w-14 shrink-0 place-items-center text-xs font-bold sm:h-13 sm:w-15 sm:text-sm ${tone}`}>
            {n <= 0 ? (e.deadline_type ? "Today" : "Now") : `${n}d`}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-semibold group-hover:text-amber-600 dark:group-hover:text-amber-400">{e.title}</p>
              {badge && (
                <span className="rounded-full bg-[var(--soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--soft-fg)]">
                  {badge}
                </span>
              )}
            </div>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[var(--muted)] sm:text-sm">
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--fg)]/80">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: e.event_categories.color }} />
                {e.event_categories.name}
              </span>
              <span>•</span>
              <span>
                {e.start_date}
                {e.end_date && e.end_date !== e.start_date && ` → ${e.end_date}`}
                {e.start_time && ` · ${e.start_time.slice(0, 5)}`}
              </span>
            </p>
            {e.description && <p className="mt-1.5 line-clamp-2 text-sm text-[var(--muted)]">{e.description}</p>}
          </div>
          <ArrowRight size={16} className="mt-1 shrink-0 text-[var(--muted)] opacity-0 transition group-hover:opacity-100" />
        </Link>
      </li>
    );
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Dashboard</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">Your upcoming events, deadlines, and project activity.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/events/new" className="hf-btn-primary">
            <Plus size={16} />
            Create event
          </Link>
          <Link href="/events" className="hf-btn-secondary">
            Browse events
          </Link>
          <Link href="/calendar" className="hf-btn-secondary">
            Calendar
          </Link>
        </div>
      </header>

      <section aria-label="Overview stats" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="hf-card flex flex-col justify-between p-4">
            <div className="flex items-center justify-between text-[var(--muted)]">
              <span className="text-xs font-medium sm:text-sm">{label}</span>
              <Icon size={16} className="shrink-0 text-amber-500" />
            </div>
            <p className="font-display mt-2 text-2xl font-bold sm:text-3xl">{value}</p>
          </div>
        ))}
      </section>

      <HomeAnnouncements announcements={ann.data ?? []} uid={uid} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold sm:text-xl">Deadlines in the next 7 days</h2>
              <Link href="/events?show=deadlines" className="text-xs font-medium text-amber-600 hover:underline dark:text-amber-400">
                View all
              </Link>
            </div>
            {deadlines.length ? (
              <ul className="space-y-2.5">{deadlines.map(renderEventRow)}</ul>
            ) : (
              <div className="hf-card p-6 text-center text-sm text-[var(--muted)]">No deadlines this week. You’re all caught up!</div>
            )}
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold sm:text-xl">Upcoming events</h2>
              <Link href="/events" className="text-xs font-medium text-amber-600 hover:underline dark:text-amber-400">
                Browse all
              </Link>
            </div>
            {events.length ? (
              <ul className="space-y-2.5">{events.slice(0, 8).map(renderEventRow)}</ul>
            ) : (
              <div className="hf-card p-6 text-center text-sm text-[var(--muted)]">No upcoming events scheduled yet.</div>
            )}
          </section>
        </div>

        <aside className="min-w-0 space-y-6">
          <section className="hf-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">My projects</h2>
              <Link href="/projects" className="text-xs font-medium text-amber-600 hover:underline dark:text-amber-400">
                Manage
              </Link>
            </div>
            {projects.length ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {projects.map((p) => (
                  <Link
                    key={p.project_id}
                    href={`/projects/${p.project_id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--card-muted)] px-3 py-1.5 text-sm font-medium transition hover:border-amber-400/60"
                  >
                    <FolderKanban size={14} className="text-amber-500" />
                    {p.projects.name}
                  </Link>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-[var(--muted)]">
                You haven’t joined a project yet.{" "}
                <Link href="/projects" className="font-medium text-[var(--fg)] underline">
                  Explore projects
                </Link>
              </p>
            )}
          </section>

          <section className="hf-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display flex items-center gap-2 text-lg font-bold">
                <Bell size={17} className="text-amber-500" />
                Notifications
              </h2>
              <Link href="/notifications" className="text-xs font-medium text-amber-600 hover:underline dark:text-amber-400">
                See all
              </Link>
            </div>
            {note.data.length ? (
              <ul className="mt-3 divide-y divide-[var(--line)]">
                {note.data.map((n) => {
                  const matchedAnn =
                    n.type === "announcement" ? ann.data?.find((a) => a.title === n.message) : undefined;
                  const isRead = !!n.read_at;
                  return (
                    <li key={n.id} className="space-y-2 py-3 first:pt-0 last:pb-0">
                      <div className="space-y-0.5">
                        <p className={`text-sm ${isRead ? "text-[var(--muted)]" : "font-semibold"}`}>{n.message}</p>
                        {matchedAnn?.body && (
                          <p className="line-clamp-3 whitespace-pre-wrap text-xs text-[var(--muted)]">
                            {matchedAnn.body}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <form action={markNotificationRead.bind(null, n.id)}>
                          <button
                            type="submit"
                            disabled={isRead}
                            className={`hf-btn-secondary py-1 text-xs ${isRead ? "cursor-default opacity-60" : ""}`}
                          >
                            <Check size={13} className={isRead ? "text-emerald-500" : ""} />
                            {isRead ? "Read" : "Mark read"}
                          </button>
                        </form>
                        <form action={deleteNotification.bind(null, n.id)}>
                          <button
                            type="submit"
                            className="hf-btn-danger py-1 text-xs"
                            aria-label={`Delete notification ${n.message}`}
                          >
                            <Trash2 size={13} />
                            Delete
                          </button>
                        </form>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-[var(--muted)]">No notifications yet.</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
