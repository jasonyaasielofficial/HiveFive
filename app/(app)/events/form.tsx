import { db } from "@/lib/supabase";
import type { Ev } from "@/lib/events";
import { saveEvent } from "./actions";

export default async function EventForm({ event, msg }: { event?: Ev; msg?: string }) {
  const supabase = await db();
  const uid = (await supabase.auth.getUser()).data.user!.id;
  const [cats, projects, mem, admin, aud] = await Promise.all([
    supabase.from("event_categories").select("id,name").order("id"),
    supabase.from("projects").select("id,name,coordinator_id").order("name"),
    supabase.from("project_members").select("project_id").eq("user_id", uid).eq("status", "active"),
    supabase.rpc("is_admin"),
    supabase.from("event_audiences").select("kind,value").eq("event_id", event?.id ?? "00000000-0000-0000-0000-000000000000"),
  ]);
  const mine = (projects.data ?? []).filter((p) => admin.data || p.coordinator_id === uid || mem.data?.some((m) => m.project_id === p.id));
  const c = "mt-1 block w-full rounded-lg border border-current/20 bg-[var(--bg)] px-3 py-2";
  const input = (name: keyof Ev, label: string, type = "text", required = false) => (
    <label className="block">{label}<input className={c} name={name} type={type} required={required} defaultValue={(event?.[name] as string) ?? ""} /></label>);
  return (
    <form action={saveEvent.bind(null, event?.id ?? null)} className="grid max-w-2xl gap-3 sm:grid-cols-2">
      <h1 className="font-display text-3xl font-bold sm:col-span-2">{event ? "Edit event" : "Create event"}</h1>
      {msg && <p role="alert" className="rounded-lg bg-amber-400/20 p-3 sm:col-span-2">{msg}</p>}
      {input("title", "Title", "text", true)}
      <label>Category<select className={c} name="category_id" required defaultValue={event?.category_id}>
        {cats.data?.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
      <label className="sm:col-span-2">Description<textarea className={c} name="description" rows={3} defaultValue={event?.description ?? ""} /></label>
      {input("start_date", "Start date", "date", !event || !!event.start_date)}{input("end_date", "End date", "date")}
      {input("start_time", "Start time", "time")}{input("end_time", "End time", "time")}
      {input("venue", "Venue")}{input("organizer", "Organizer")}
      {input("registration_url", "Registration link", "url")}{input("reference_url", "Reference link", "url")}
      {input("banner_url", "Banner image link", "url")}
      <label>Deadline type<select className={c} name="deadline_type" defaultValue={event?.deadline_type ?? ""}>
        <option value="">Not a deadline</option><option value="submission">Submission</option><option value="registration">Registration</option></select></label>
      <label>Project<select className={c} name="project_id" defaultValue={event?.project_id ?? ""}><option value="">None</option>
        {mine.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label><input type="checkbox" name="requires_registration" defaultChecked={event?.requires_registration} /> Requires registration</label>
      {input("registration_limit", "Places (blank = unlimited)", "number")}
      <label>Target batch<input className={c} name="batch" defaultValue={aud.data?.find((a) => a.kind === "batch")?.value ?? ""} /></label>
      {admin.data && <label><input type="checkbox" name="everyone" defaultChecked={aud.data?.some((a) => a.kind === "everyone")} /> Remind everyone</label>}
      <button className="rounded-lg bg-amber-400 py-2 font-semibold text-black sm:col-span-2">Save event</button>
    </form>
  );
}
