import { notFound } from "next/navigation";
import { db } from "@/lib/supabase";
import { allEvents, today } from "@/lib/events";
import { retry, setRole, setStatus } from "../extra-actions";
export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string; q?: string }> }) {
  const s = await db();
  if (!(await s.rpc("is_admin")).data) notFound();
  const { msg, q = "" } = await searchParams;
  const [users, roles, members, projects, failed, events] = await Promise.all([
    s.from("profiles").select("*").order("full_name"), s.from("user_roles").select("user_id,role"),
    s.from("project_members").select("project_id").eq("status", "active"), s.from("projects").select("id,name"),
    s.from("notification_logs").select("id,error_message,events(title)").eq("delivery_status", "failed"), allEvents()]);
  const top = (projects.data ?? []).map((p) => ({ name: p.name, n: members.data?.filter((m) => m.project_id === p.id).length ?? 0 })).filter((p) => p.n).sort((a, b) => b.n - a.n);
  const months: Record<string, number> = {};
  events.forEach((e) => { if (e.start_date) months[e.start_date.slice(0, 7)] = (months[e.start_date.slice(0, 7)] ?? 0) + 1; });
  const stats = [["Members", users.data?.length], ["Events", events.length], ["Active projects", top.length],
    ["Upcoming deadlines", events.filter((e) => e.deadline_type && e.status === "published" && (e.end_date ?? "") >= today()).length]];
  const c = "rounded-lg border border-current/20 bg-[var(--bg)] px-2 py-1";
  const h = "font-display mt-6 text-xl font-bold";
  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-3xl font-bold">Administration</h1><p role="status">{msg}</p>
      <dl className="flex flex-wrap gap-8">{stats.map(([k, v]) => <div key={k}><dt className="text-sm">{k}</dt><dd className="font-display text-3xl">{v}</dd></div>)}</dl>
      <h2 className={h}>Most active projects</h2><p>{top.slice(0, 5).map((p) => `${p.name} (${p.n})`).join(", ") || "No members yet."}</p>
      <h2 className={h}>Events per month</h2><p>{Object.entries(months).sort().map(([m, n]) => `${m}: ${n}`).join(", ")}</p>
      <h2 className={h}>Members</h2>
      <form className="my-2"><input className={c} name="q" defaultValue={q} placeholder="Search name or email" aria-label="Search members" /></form>
      <ul>{users.data?.filter((u) => `${u.full_name} ${u.email}`.toLowerCase().includes(q.toLowerCase())).map((u) => {
        const role = roles.data?.find((r) => r.user_id === u.id)?.role;
        return <li key={u.id} className="flex flex-wrap items-center gap-3 border-b border-current/10 py-2">
          <span>{u.full_name || "Unnamed"} <span className="text-sm opacity-60">{u.email} {u.batch} ({u.status})</span></span>
          <form action={setRole.bind(null, u.id)} className="flex gap-2"><select name="role" key={role} defaultValue={role} className={c} aria-label="Role">
            <option value="member">Member</option><option value="admin">Admin</option><option value="super_admin">Super admin</option></select><button className="underline">Set role</button></form>
          <form action={setStatus.bind(null, u.id, u.status === "active" ? "suspended" : "active")}><button className="underline">{u.status === "active" ? "Suspend" : "Reactivate"}</button></form></li>; })}</ul>
      <h2 className={h}>Failed emails</h2>
      <ul className="text-sm">{failed.data?.map((l) => <li key={l.id}>{(l.events as unknown as { title: string })?.title}: {l.error_message}{" "}
        <form action={retry.bind(null, l.id)} className="inline"><button className="underline">Retry</button></form></li>)}</ul>
      {!failed.data?.length && <p>None.</p>}
    </div>
  );
}
