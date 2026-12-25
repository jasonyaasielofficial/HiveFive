import { notFound } from "next/navigation";
import { Calendar, Clock, FolderKanban, Search, Users } from "lucide-react";
import { db } from "@/lib/supabase";
import { allEvents, today } from "@/lib/events";
import { retry, setRole, setStatus } from "../extra-actions";

export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string; q?: string }> }) {
  const s = await db();
  if (!(await s.rpc("is_admin")).data) notFound();
  const { msg, q = "" } = await searchParams;
  const [users, roles, members, projects, failed, events] = await Promise.all([
    s.from("profiles").select("*").order("full_name"),
    s.from("user_roles").select("user_id,role"),
    s.from("project_members").select("project_id").eq("status", "active"),
    s.from("projects").select("id,name"),
    s.from("notification_logs").select("id,error_message,events(title)").eq("delivery_status", "failed"),
    allEvents(),
  ]);

  const top = (projects.data ?? [])
    .map((p) => ({ name: p.name, n: members.data?.filter((m) => m.project_id === p.id).length ?? 0 }))
    .filter((p) => p.n)
    .sort((a, b) => b.n - a.n);

  const months: Record<string, number> = {};
  events.forEach((e) => {
    if (e.start_date) months[e.start_date.slice(0, 7)] = (months[e.start_date.slice(0, 7)] ?? 0) + 1;
  });

  const stats = [
    { label: "Members", value: users.data?.length ?? 0, icon: Users },
    { label: "Events", value: events.length, icon: Calendar },
    { label: "Active projects", value: top.length, icon: FolderKanban },
    {
      label: "Upcoming deadlines",
      value: events.filter((e) => e.deadline_type && e.status === "published" && (e.end_date ?? "") >= today()).length,
      icon: Clock,
    },
  ];

  const filteredUsers =
    users.data?.filter((u) => `${u.full_name} ${u.email}`.toLowerCase().includes(q.toLowerCase())) ?? [];

  return (
    <div className="max-w-5xl space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Administration</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Platform metrics, member management, and email delivery status.</p>
      </header>

      {msg && (
        <p role="status" className="rounded-xl border border-amber-400/40 bg-amber-400/15 px-4 py-3 text-sm font-medium">
          {msg}
        </p>
      )}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="hf-card p-4">
            <div className="flex items-center justify-between text-[var(--muted)]">
              <span className="text-xs font-medium sm:text-sm">{label}</span>
              <Icon size={16} className="text-amber-500" />
            </div>
            <p className="font-display mt-2 text-2xl font-bold sm:text-3xl">{value}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="hf-card space-y-2 p-5">
          <h2 className="font-display text-lg font-bold">Most active projects</h2>
          <p className="text-sm text-[var(--muted)]">
            {top.slice(0, 5).map((p) => `${p.name} (${p.n})`).join(", ") || "No members yet."}
          </p>
        </section>

        <section className="hf-card space-y-2 p-5">
          <h2 className="font-display text-lg font-bold">Events per month</h2>
          <p className="text-sm text-[var(--muted)]">
            {Object.entries(months)
              .sort()
              .map(([m, n]) => `${m}: ${n}`)
              .join(", ") || "No dated events."}
          </p>
        </section>
      </div>

      <section className="hf-card space-y-4 p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-lg font-bold">Members ({filteredUsers.length})</h2>
          <form className="relative w-full sm:w-64">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
            <input className="hf-input pl-9 text-sm" name="q" defaultValue={q} placeholder="Search name or email" aria-label="Search members" />
          </form>
        </div>

        <ul className="divide-y divide-[var(--line)]">
          {filteredUsers.map((u) => {
            const role = roles.data?.find((r) => r.user_id === u.id)?.role;
            return (
              <li key={u.id} className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 lg:flex-row lg:items-center">
                <div className="min-w-0">
                  <p className="font-semibold">{u.full_name || "Unnamed"}</p>
                  <p className="truncate text-xs text-[var(--muted)] sm:text-sm">
                    {u.email} {u.batch && `· ${u.batch}`} ·{" "}
                    <span className={u.status === "active" ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"}>
                      {u.status}
                    </span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <form action={setRole.bind(null, u.id)} className="flex items-center gap-2">
                    <select name="role" key={role} defaultValue={role} className="hf-input w-auto py-1.5 text-xs sm:text-sm" aria-label="Role">
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                      <option value="super_admin">Super admin</option>
                    </select>
                    <button className="hf-btn-secondary py-1.5 text-xs">Set role</button>
                  </form>
                  <form action={setStatus.bind(null, u.id, u.status === "active" ? "suspended" : "active")}>
                    <button className={u.status === "active" ? "hf-btn-danger py-1.5 text-xs" : "hf-btn-secondary py-1.5 text-xs"}>
                      {u.status === "active" ? "Suspend" : "Reactivate"}
                    </button>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="hf-card space-y-3 p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold">Failed emails</h2>
        {failed.data?.length ? (
          <ul className="divide-y divide-[var(--line)] text-sm">
            {failed.data.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                <span>
                  <strong>{(l.events as unknown as { title: string })?.title}</strong>: {l.error_message}
                </span>
                <form action={retry.bind(null, l.id)}>
                  <button className="hf-btn-secondary py-1 text-xs">Retry</button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[var(--muted)]">No failed email deliveries.</p>
        )}
      </section>
    </div>
  );
}
