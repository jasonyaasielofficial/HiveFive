import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/supabase";
import { allEvents, when } from "@/lib/events";
import { membership } from "../actions";
import ProjectForm from "../form";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string }> }) {
  const { id } = await params;
  const { msg } = await searchParams;
  const supabase = await db();
  const uid = (await supabase.auth.getUser()).data.user!.id;
  const [{ data: p }, members, people, { data: admin }, events] = await Promise.all([
    supabase.from("projects").select("*").eq("id", id).single(),
    supabase.from("project_members").select("user_id,status").eq("project_id", id),
    supabase.from("member_directory").select("id,full_name").order("full_name"),
    supabase.rpc("is_admin"),
    allEvents(),
  ]);
  if (!p) notFound();
  const all = members.data ?? [];
  const me = all.find((m) => m.user_id === uid)?.status;
  const manage = admin || p.coordinator_id === uid;
  const name = (u: string) => people.data?.find((x) => x.id === u)?.full_name || "Unnamed member";
  const btn = (text: string, act: "join" | "accept" | "approve" | "remove", user: string | null = null) =>
    <form action={membership.bind(null, id, act, user)} className="inline"><button className="mr-3 underline">{text}</button></form>;
  const h = "font-display text-xl font-bold mt-6 mb-2";
  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-3xl font-bold">{p.name}</h1>
      {msg && <p role="status">{msg}</p>}
      <p>{p.description}</p>
      <p className="text-sm opacity-75">{p.category} {p.start_date}{p.end_date && ` to ${p.end_date}`} {p.coordinator_id && `Coordinator: ${name(p.coordinator_id)}`}</p>
      <div className="mt-2">
        {!me && btn(p.join_policy === "open" ? "Join project" : "Request to join", "join")}
        {me === "invited" && btn("Accept invitation", "accept")}
        {me && btn(me === "active" ? "Leave project" : me === "pending" ? "Withdraw request" : "Decline", "remove")}
      </div>
      <h2 className={h}>Events</h2>
      <ul>{events.filter((e) => e.project_id === id && e.status !== "archived").map((e) => <li key={e.id}><Link href={`/events/${e.id}`} className="underline">{e.title}</Link>, {when(e)}</li>)}</ul>
      <h2 className={h}>Members</h2>
      <ul>{all.map((m) => <li key={m.user_id} className="py-1">{name(m.user_id)}{m.status !== "active" && ` (${m.status})`}{" "}
        {manage && m.status === "pending" && btn("Approve", "approve", m.user_id)}
        {manage && m.user_id !== uid && btn("Remove", "remove", m.user_id)}</li>)}</ul>
      {!all.length && <p>No members yet.</p>}
      {manage && <form action={membership.bind(null, id, "invite", null)} className="mt-3 flex gap-2">
        <select name="user" required aria-label="Member to invite" className="rounded-lg border border-current/20 bg-[var(--bg)] px-3 py-2"><option value="">Choose a member</option>
          {people.data?.filter((x) => !all.some((m) => m.user_id === x.id)).map((x) => <option key={x.id} value={x.id}>{x.full_name || "Unnamed member"}</option>)}</select>
        <button className="underline">Invite</button></form>}
      {admin && <details className="mt-6"><summary className="cursor-pointer underline">Project settings</summary><ProjectForm project={p} people={people.data ?? []} /></details>}
    </div>
  );
}
