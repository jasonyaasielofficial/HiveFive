import { saveProject } from "./actions";
type P = { id: string; name: string; description: string | null; category: string | null; coordinator_id: string | null; join_policy: string; start_date: string | null; end_date: string | null };

export default function ProjectForm({ project: p, people }: { project?: P; people: { id: string; full_name: string }[] }) {
  const c = "block w-full rounded-lg border border-current/20 bg-[var(--bg)] px-3 py-2";
  return (
    <form action={saveProject.bind(null, p?.id ?? null)} className="mt-3 grid max-w-md gap-2">
      <input className={c} name="name" placeholder="Project name" aria-label="Project name" required defaultValue={p?.name} />
      <textarea className={c} name="description" placeholder="Description" aria-label="Description" defaultValue={p?.description ?? ""} />
      <input className={c} name="category" placeholder="Category" aria-label="Category" defaultValue={p?.category ?? ""} />
      <label>Coordinator<select className={c} name="coordinator_id" defaultValue={p?.coordinator_id ?? ""}><option value="">None</option>
        {people.map((x) => <option key={x.id} value={x.id}>{x.full_name || "Unnamed member"}</option>)}</select></label>
      <label>Joining<select className={c} name="join_policy" defaultValue={p?.join_policy ?? "open"}><option value="open">Open</option><option value="approval">Needs approval</option></select></label>
      <label>Starts<input className={c} type="date" name="start_date" defaultValue={p?.start_date ?? ""} /></label>
      <label>Ends<input className={c} type="date" name="end_date" defaultValue={p?.end_date ?? ""} /></label>
      <button className="rounded-lg bg-amber-400 py-2 font-semibold text-black">Save project</button>
    </form>
  );
}
