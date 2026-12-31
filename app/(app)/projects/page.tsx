import Link from "next/link";
import { ArrowRight, FolderKanban } from "lucide-react";
import { db, getUser } from "@/lib/supabase";
import ProjectForm from "./form";

export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const [supabase, user] = await Promise.all([db(), getUser()]);
  const uid = user!.id;
  const [projects, mine, admin, people] = await Promise.all([
    supabase.from("projects").select("*").order("name"),
    supabase.from("project_members").select("project_id,status").eq("user_id", uid),
    supabase.rpc("is_admin"),
    supabase.from("member_directory").select("id,full_name"),
  ]);

  const { msg } = await searchParams;
  const state = (id: string) => mine.data?.find((m) => m.project_id === id)?.status;
  const label: Record<string, string> = { active: "Joined", pending: "Request pending", invited: "You’re invited" };
  const statusStyle: Record<string, string> = {
    active: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    pending: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
    invited: "bg-[var(--soft)] text-[var(--soft-fg)]",
  };
  const list = [...(projects.data ?? [])].sort((a, b) => Number(!state(a.id)) - Number(!state(b.id)));
  const messageIsError = !!msg && msg !== "Saved." && msg !== "Project and all its events deleted.";

  return (
    <div className="max-w-4xl space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Projects</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Join active projects, manage invitations, and follow project events.</p>
      </header>

      {msg && (
        <p
          role={messageIsError ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            messageIsError
              ? "border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300"
              : "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          }`}
        >
          {msg}
        </p>
      )}

      {list.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {list.map((p, index) => {
            const st = state(p.id);
            return (
              <li key={p.id} className="hf-fade-up min-w-0" style={{ animationDelay: `${index * 55}ms` }}>
                <Link
                  href={`/projects/${p.id}`}
                  className="hf-card group flex h-full min-w-0 items-start justify-between gap-3 p-4 transition hover:-translate-y-0.5 hover:border-[var(--accent)]/60"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <FolderKanban size={16} className="shrink-0 text-[var(--accent)]" />
                      <h2 className="font-semibold group-hover:text-[var(--accent)]">{p.name}</h2>
                      {st && (
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusStyle[st] ?? "bg-[var(--soft)] text-[var(--soft-fg)]"}`}>
                          {label[st]}
                        </span>
                      )}
                    </div>
                    {p.description && (
                      <p className="line-clamp-3 whitespace-pre-wrap text-sm text-[var(--muted)]">{p.description}</p>
                    )}
                  </div>
                  <ArrowRight size={16} className="mt-1 shrink-0 text-[var(--muted)] opacity-0 transition group-hover:opacity-100" />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="hf-card flex flex-col items-center p-8 text-center">
          <span className="rounded-2xl bg-[var(--soft)] p-3 text-[var(--accent)]">
            <FolderKanban size={22} />
          </span>
          <h2 className="mt-3 font-display text-lg font-bold">No projects yet</h2>
          <p className="mt-1 max-w-sm text-sm text-[var(--muted)]">
            Projects bring members, announcements, and event schedules together in one place.
          </p>
          {admin.data && (
            <p className="mt-2 text-sm text-[var(--muted)]">Use “Create a project” below to get started.</p>
          )}
        </div>
      )}

      {admin.data && (
        <details className="hf-card p-5 sm:p-6">
          <summary className="font-display cursor-pointer text-lg font-bold">Create a project</summary>
          <ProjectForm people={people.data ?? []} />
        </details>
      )}
    </div>
  );
}
