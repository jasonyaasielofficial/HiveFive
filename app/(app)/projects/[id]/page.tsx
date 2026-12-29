import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Plus, Trash2, Users } from "lucide-react";
import { db, getUser } from "@/lib/supabase";
import { allEvents, when } from "@/lib/events";
import { deleteProject, deleteProjectEvent, membership } from "../actions";
import ProjectForm from "../form";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const [{ id }, { msg }, supabase, user] = await Promise.all([params, searchParams, db(), getUser()]);
  const uid = user!.id;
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
  const canCreateEvent = admin || p.coordinator_id === uid || all.some((m) => m.user_id === uid && m.status === "active");
  const name = (u: string) => people.data?.find((x) => x.id === u)?.full_name || "Unnamed member";
  const projectEvents = events.filter((e) => e.project_id === id && e.status !== "archived");

  const btn = (text: string, act: "join" | "accept" | "approve" | "remove", user: string | null = null, primary = false) => (
    <form action={membership.bind(null, id, act, user)} className="inline">
      <button className={primary ? "hf-btn-primary" : "hf-btn-secondary"}>{text}</button>
    </form>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/projects" className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--muted)] hover:text-[var(--fg)]">
          <ArrowLeft size={15} />
          All projects
        </Link>
      </div>

      {msg && (
        <p role="status" className="rounded-xl border border-[var(--accent)]/40 bg-[var(--soft)] px-4 py-3 text-sm font-medium text-[var(--soft-fg)]">
          {msg}
        </p>
      )}

      <section className="hf-card space-y-4 p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            {p.category && (
              <span className="mb-2 inline-block rounded-full bg-[var(--card-muted)] px-3 py-0.5 text-xs font-semibold text-[var(--muted)]">
                {p.category}
              </span>
            )}
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{p.name}</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            {!me && btn(p.join_policy === "open" ? "Join project" : "Request to join", "join", null, true)}
            {me === "invited" && btn("Accept invitation", "accept", null, true)}
            {me && btn(me === "active" ? "Leave project" : me === "pending" ? "Withdraw request" : "Decline", "remove")}
          </div>
        </div>

        {p.description && <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{p.description}</p>}

        <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-[var(--line)] pt-3 text-sm text-[var(--muted)]">
          {(p.start_date || p.end_date) && (
            <span>
              Timeline: <strong className="text-[var(--fg)]">{p.start_date}{p.end_date && ` → ${p.end_date}`}</strong>
            </span>
          )}
          {p.coordinator_id && (
            <span>
              Coordinator: <strong className="text-[var(--fg)]">{name(p.coordinator_id)}</strong>
            </span>
          )}
        </div>
      </section>

      <section className="hf-card space-y-3 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display flex items-center gap-2 text-lg font-bold">
            <Calendar size={18} className="text-[var(--accent)]" />
            Events ({projectEvents.length})
          </h2>
          {canCreateEvent && (
            <Link href={`/events/new?project=${encodeURIComponent(id)}`} className="hf-btn-primary py-1.5 text-sm">
              <Plus size={15} />
              Add event
            </Link>
          )}
        </div>
        {projectEvents.length ? (
          <ul className="divide-y divide-[var(--line)]">
            {projectEvents.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <Link href={`/events/${e.id}`} className="font-medium hover:text-[var(--accent)] hover:underline">
                    {e.title}
                  </Link>
                  <p className="text-xs text-[var(--muted)]">{when(e)}</p>
                </div>
                {admin && (
                  <details className="relative shrink-0">
                    <summary className="hf-btn-danger list-none py-1 text-xs">
                      <Trash2 size={13} />
                      Delete
                    </summary>
                    <div className="hf-card absolute right-0 z-20 mt-1.5 w-52 space-y-2 p-3 shadow-lg">
                      <p className="text-xs text-[var(--muted)]">Delete only this event?</p>
                      <form action={deleteProjectEvent.bind(null, id, e.id)}>
                        <button type="submit" className="hf-btn-danger w-full py-1 text-xs">
                          Confirm delete
                        </button>
                      </form>
                    </div>
                  </details>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[var(--muted)]">No events linked to this project yet.</p>
        )}
      </section>

      <section className="hf-card space-y-4 p-5 sm:p-6">
        <h2 className="font-display flex items-center gap-2 text-lg font-bold">
          <Users size={18} className="text-[var(--accent)]" />
          Members ({all.length})
        </h2>
        {all.length ? (
          <ul className="divide-y divide-[var(--line)]">
            {all.map((m) => (
              <li key={m.user_id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{name(m.user_id)}</span>
                  {m.status !== "active" && (
                    <span className="rounded-full bg-[var(--soft)] px-2 py-0.5 text-xs font-semibold capitalize text-[var(--soft-fg)]">
                      {m.status}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {manage && m.status === "pending" && btn("Approve", "approve", m.user_id, true)}
                  {manage && m.user_id !== uid && btn("Remove", "remove", m.user_id)}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[var(--muted)]">No members yet.</p>
        )}

        {manage && (
          <form action={membership.bind(null, id, "invite", null)} className="flex flex-col gap-2 border-t border-[var(--line)] pt-4 sm:flex-row">
            <select name="user" required aria-label="Member to invite" className="hf-input">
              <option value="">Choose a member to invite</option>
              {people.data
                ?.filter((x) => !all.some((m) => m.user_id === x.id))
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.full_name || "Unnamed member"}
                  </option>
                ))}
            </select>
            <button className="hf-btn-primary shrink-0">Send invite</button>
          </form>
        )}
      </section>

      {admin && (
        <>
          <details className="hf-card p-5 sm:p-6">
            <summary className="font-display cursor-pointer text-lg font-bold">Project settings</summary>
            <ProjectForm project={p} people={people.data ?? []} />
          </details>

          <section className="hf-card space-y-3 border-red-500/30 bg-red-500/[0.03] p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-red-500">Danger zone</h2>
            <p className="text-sm text-[var(--muted)]">
              Deleting this main project will also permanently delete all of its events (sub-parts) and memberships.
            </p>
            <details className="inline-block">
              <summary className="hf-btn-danger list-none">
                <Trash2 size={15} />
                Delete main project
              </summary>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <span className="text-xs text-[var(--muted)]">This cannot be undone.</span>
                <form action={deleteProject.bind(null, id)}>
                  <button type="submit" className="hf-btn-danger">
                    Yes, delete project &amp; all sub-parts
                  </button>
                </form>
              </div>
            </details>
          </section>
        </>
      )}
    </div>
  );
}
