import { saveProject } from "./actions";

type P = {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  coordinator_id: string | null;
  join_policy: string;
  start_date: string | null;
  end_date: string | null;
};

export default function ProjectForm({ project: p, people }: { project?: P; people: { id: string; full_name: string }[] }) {
  return (
    <form action={saveProject.bind(null, p?.id ?? null)} className="mt-4 grid max-w-xl gap-3.5 sm:grid-cols-2">
      <label className="block space-y-1 text-sm font-medium sm:col-span-2">
        <span>Project name</span>
        <input className="hf-input" name="name" placeholder="Project name" required defaultValue={p?.name} />
      </label>

      <label className="block space-y-1 text-sm font-medium sm:col-span-2">
        <span>Description</span>
        <textarea className="hf-input" name="description" rows={3} placeholder="Description" defaultValue={p?.description ?? ""} />
      </label>

      <label className="block space-y-1 text-sm font-medium">
        <span>Category</span>
        <input className="hf-input" name="category" placeholder="Category" defaultValue={p?.category ?? ""} />
      </label>

      <label className="block space-y-1 text-sm font-medium">
        <span>Coordinator</span>
        <select className="hf-input" name="coordinator_id" defaultValue={p?.coordinator_id ?? ""}>
          <option value="">None</option>
          {people.map((x) => (
            <option key={x.id} value={x.id}>
              {x.full_name || "Unnamed member"}
            </option>
          ))}
        </select>
      </label>

      <label className="block space-y-1 text-sm font-medium">
        <span>Joining policy</span>
        <select className="hf-input" name="join_policy" defaultValue={p?.join_policy ?? "open"}>
          <option value="open">Open</option>
          <option value="approval">Needs approval</option>
        </select>
      </label>

      <div className="hidden sm:block" />

      <label className="block space-y-1 text-sm font-medium">
        <span>Starts</span>
        <input className="hf-input" type="date" name="start_date" defaultValue={p?.start_date ?? ""} />
      </label>

      <label className="block space-y-1 text-sm font-medium">
        <span>Ends</span>
        <input className="hf-input" type="date" name="end_date" defaultValue={p?.end_date ?? ""} />
      </label>

      <div className="pt-2 sm:col-span-2">
        <button type="submit" className="hf-btn-primary">
          Save project
        </button>
      </div>
    </form>
  );
}
