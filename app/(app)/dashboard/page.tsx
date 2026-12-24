import { db } from "@/lib/supabase";

type Ev = { id: string; title: string; description: string | null; start_date: string; end_date: string | null; start_time: string | null;
  deadline_type: string | null; project_id: string | null; created_by: string | null; event_categories: { name: string; color: string } };

export default async function Dashboard() {
  const supabase = await db();
  const uid = (await supabase.auth.getUser()).data.user!.id;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(new Date());
  const [ev, mem, reg, note] = await Promise.all([
    supabase.from("events").select("*, event_categories(name,color)").eq("status", "published").eq("date_precision", "exact")
      .or(`end_date.gte.${today},and(end_date.is.null,start_date.gte.${today})`).order("start_date"),
    supabase.from("project_members").select("project_id, projects(name)").eq("user_id", uid).eq("status", "active"),
    supabase.from("event_registrations").select("event_id").eq("user_id", uid).eq("status", "registered"),
    supabase.from("notifications").select("id,message").order("created_at", { ascending: false }).limit(5),
  ]);
  if (ev.error || mem.error || reg.error || note.error) return <p role="alert">Couldn’t load your dashboard. Refresh to try again.</p>;

  const events = ev.data as unknown as Ev[];
  const projects = mem.data as unknown as { project_id: string; projects: { name: string } }[];
  const days = (d: string) => Math.round((Date.parse(d) - Date.parse(today)) / 86400000);
  const due = (e: Ev) => days((e.deadline_type && e.end_date) || e.start_date);
  const status = (e: Ev) => reg.data.some((r) => r.event_id === e.id) ? "Registered"
    : projects.some((p) => p.project_id === e.project_id) ? "Your project" : e.created_by === uid ? "Created by you" : "";
  const mine = events.filter(status);
  const deadlines = events.filter((e) => e.deadline_type && due(e) <= 7).sort((a, b) => due(a) - due(b));
  const stats = [["Upcoming events", events.length], ["My events", mine.length], ["My deadlines", mine.filter((e) => e.deadline_type).length],
    ["Events this week", events.filter((e) => days(e.start_date) <= 6).length], ["My projects", projects.length]];

  const row = (e: Ev) => {
    const n = due(e);
    const tone = n <= 1 ? "bg-red-600 text-white" : n <= 3 ? "bg-orange-500 text-black" : n <= 7 ? "bg-amber-300 text-black" : "bg-current/10";
    return (
      <li key={e.id} className="flex gap-4 border-b border-current/10 py-3">
        <span className={`hex grid h-14 w-16 shrink-0 place-items-center text-sm font-bold ${tone}`}>{n <= 0 ? (e.deadline_type ? "Today" : "Now") : `${n}d`}</span>
        <div>
          <p className="font-semibold">{e.title}</p>
          <p className="text-sm opacity-75"><span style={{ color: e.event_categories.color }}>● </span>{e.event_categories.name}, {e.start_date}
            {e.end_date && e.end_date !== e.start_date && ` to ${e.end_date}`} {e.start_time?.slice(0, 5)} {status(e) && `(${status(e)})`}</p>
          {e.description && <p className="text-sm">{e.description}</p>}
        </div>
      </li>
    );
  };
  const h = "font-display text-xl font-bold mt-8 mb-2";
  return (
    <div className="max-w-4xl">
      <h1 className="font-display text-3xl font-bold">Dashboard</h1>
      <p className="mt-3 flex flex-wrap gap-4 underline"><a href="/events/new">Create event</a><a href="/events">Browse events</a><a href="/calendar">View calendar</a><a href="/projects">My projects and invitations</a></p>
      <dl className="mt-4 flex flex-wrap gap-x-10 gap-y-3">
        {stats.map(([k, v]) => <div key={k}><dt className="text-sm opacity-70">{k}</dt><dd className="font-display text-3xl">{v}</dd></div>)}
      </dl>
      <h2 className={h}>Deadlines in the next 7 days</h2>
      <ul>{deadlines.length ? deadlines.map(row) : <li>No deadlines this week.</li>}</ul>
      <h2 className={h}>Upcoming events</h2>
      <ul>{events.length ? events.slice(0, 8).map(row) : <li>No upcoming events.</li>}</ul>
      <h2 className={h}>My projects</h2>
      <p>{projects.map((p) => p.projects.name).join(", ") || "You haven’t joined a project yet."}</p>
      <h2 className={h}>Notifications</h2>
      <ul>{note.data.length ? note.data.map((n) => <li key={n.id}>{n.message}</li>) : <li>No notifications yet.</li>}</ul>
    </div>
  );
}
