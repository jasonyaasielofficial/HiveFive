import { db } from "@/lib/supabase";
import { task } from "../extra-actions";
export default async function Page() {
  const { data } = await (await db()).from("personal_tasks").select("*").order("done").order("due_at");
  const c = "rounded-lg border border-current/20 bg-transparent px-3 py-2";
  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-3xl font-bold">My tasks</h1>
      <form action={task.bind(null, null, "add")} className="my-4 flex flex-wrap gap-2">
        <input className={c} name="title" placeholder="New task" aria-label="Task" required /><input className={c} type="datetime-local" name="due" aria-label="Due" /><button className="underline">Add task</button></form>
      <ul>{data?.map((t) => <li key={t.id} className="flex flex-wrap gap-3 border-b border-current/10 py-2">
        <span className={t.done ? "line-through opacity-60" : ""}>{t.title} {t.due_at && new Date(t.due_at).toLocaleString("en-GB", { timeZone: "Asia/Colombo" })}</span>
        {!t.done && <form action={task.bind(null, t.id, "done")}><button className="underline">Done</button></form>}
        <form action={task.bind(null, t.id, "delete")}><button className="underline">Delete</button></form></li>)}</ul>
      {!data?.length && <p>No tasks yet.</p>}
    </div>
  );
}
