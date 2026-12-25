import { Check, Plus, Trash2 } from "lucide-react";
import { db } from "@/lib/supabase";
import { task } from "../extra-actions";

export default async function Page() {
  const { data } = await (await db()).from("personal_tasks").select("*").order("done").order("due_at");

  return (
    <div className="max-w-3xl space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">My tasks</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Keep track of your personal action items and due dates.</p>
      </header>

      <form action={task.bind(null, null, "add")} className="hf-card grid gap-2.5 p-4 sm:grid-cols-[1fr_auto_auto]">
        <input className="hf-input" name="title" placeholder="Add a new task..." aria-label="Task" required />
        <input className="hf-input sm:w-auto" type="datetime-local" name="due" aria-label="Due" />
        <button type="submit" className="hf-btn-primary shrink-0">
          <Plus size={16} />
          Add task
        </button>
      </form>

      {data?.length ? (
        <ul className="space-y-2.5">
          {data.map((t) => (
            <li
              key={t.id}
              className="hf-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <p className={`font-medium ${t.done ? "line-through text-[var(--muted)]" : ""}`}>{t.title}</p>
                {t.due_at && (
                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    Due: {new Date(t.due_at).toLocaleString("en-GB", { timeZone: "Asia/Colombo" })}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {!t.done && (
                  <form action={task.bind(null, t.id, "done")}>
                    <button className="hf-btn-secondary py-1.5 text-xs">
                      <Check size={14} className="text-emerald-500" />
                      Done
                    </button>
                  </form>
                )}
                <form action={task.bind(null, t.id, "delete")}>
                  <button className="hf-btn-danger py-1.5 text-xs" aria-label={`Delete ${t.title}`}>
                    <Trash2 size={14} />
                    Delete
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="hf-card p-8 text-center text-sm text-[var(--muted)]">No tasks yet. Add one above to get started!</div>
      )}
    </div>
  );
}
