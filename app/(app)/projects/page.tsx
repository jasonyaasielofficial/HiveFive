import Link from "next/link";
import { db } from "@/lib/supabase";
import ProjectForm from "./form";

export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const supabase = await db();
  const uid = (await supabase.auth.getUser()).data.user!.id;
  const [projects, mine, admin, people] = await Promise.all([
    supabase.from("projects").select("*").order("name"),
    supabase.from("project_members").select("project_id,status").eq("user_id", uid),
    supabase.rpc("is_admin"),
    supabase.from("member_directory").select("id,full_name"),
  ]);
  const { msg } = await searchParams;
  const state = (id: string) => mine.data?.find((m) => m.project_id === id)?.status;
  const label: Record<string, string> = { active: "Joined", pending: "Request pending", invited: "You’re invited" };
  const list = [...(projects.data ?? [])].sort((a, b) => Number(!state(a.id)) - Number(!state(b.id)));
  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-3xl font-bold">Projects</h1>
      {msg && <p role="status">{msg}</p>}
      <ul>{list.map((p) => <li key={p.id} className="border-b border-current/10 py-3">
        <Link href={`/projects/${p.id}`} className="font-semibold underline">{p.name}</Link> <span className="text-sm text-amber-500">{label[state(p.id) ?? ""]}</span>
        <p className="text-sm opacity-75">{p.description}</p></li>)}</ul>
      {!list.length && <p>No projects yet.</p>}
      {admin.data && <details className="mt-4"><summary className="cursor-pointer underline">Create a project</summary><ProjectForm people={people.data ?? []} /></details>}
    </div>
  );
}
