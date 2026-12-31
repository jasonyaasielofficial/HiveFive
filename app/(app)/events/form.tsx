import { db, getUser } from "@/lib/supabase";
import type { Ev } from "@/lib/events";
import { saveEvent } from "./actions";

export default async function EventForm({ event, msg, projectId }: { event?: Ev; msg?: string; projectId?: string }) {
  const [supabase, user] = await Promise.all([db(), getUser()]);
  const uid = user!.id;
  const [cats, projects, mem, admin, aud] = await Promise.all([
    supabase.from("event_categories").select("id,name").order("id"),
    supabase.from("projects").select("id,name,coordinator_id").order("name"),
    supabase.from("project_members").select("project_id").eq("user_id", uid).eq("status", "active"),
    supabase.rpc("is_admin"),
    supabase
      .from("event_audiences")
      .select("kind,value")
      .eq("event_id", event?.id ?? "00000000-0000-0000-0000-000000000000"),
  ]);

  const mine = (projects.data ?? []).filter(
    (p) => admin.data || p.coordinator_id === uid || mem.data?.some((m) => m.project_id === p.id)
  );

  const input = (name: keyof Ev, label: string, type = "text", required = false) => (
    <label className="block space-y-1.5 text-sm font-medium">
      <span>{label}</span>
      <input
        className="hf-input"
        name={name}
        type={type}
        required={required}
        defaultValue={(event?.[name] as string) ?? ""}
      />
    </label>
  );

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          {event ? "Edit event" : "Create event"}
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Fill in the details below to publish or update your event.</p>
      </header>

      <form action={saveEvent.bind(null, event?.id ?? null)} className="hf-card grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
        {msg && (
          <p role="alert" className="rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm font-medium text-red-700 dark:text-red-300 sm:col-span-2">
            {msg}
          </p>
        )}

        <div className="space-y-1 border-b border-[var(--line)] pb-2 sm:col-span-2">
          <h2 className="font-display font-bold">Event details</h2>
          <p className="text-xs text-[var(--muted)]">Give your event a clear title and description.</p>
        </div>

        {input("title", "Title", "text", true)}

        <label className="block space-y-1.5 text-sm font-medium">
          <span>Category</span>
          <select className="hf-input" name="category_id" required defaultValue={event?.category_id}>
            {cats.data?.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5 text-sm font-medium sm:col-span-2">
          <span>Description</span>
          <textarea className="hf-input" name="description" rows={3} defaultValue={event?.description ?? ""} />
        </label>

        <div className="space-y-1 border-b border-[var(--line)] pb-2 sm:col-span-2">
          <h2 className="font-display font-bold">Date and venue</h2>
          <p className="text-xs text-[var(--muted)]">Add the schedule and where members can join.</p>
        </div>

        {input("start_date", "Start date", "date", !event || !!event.start_date)}
        {input("end_date", "End date", "date")}
        {input("start_time", "Start time", "time")}
        {input("end_time", "End time", "time")}
        {input("venue", "Venue")}
        {input("organizer", "Organizer")}

        <div className="space-y-1 border-b border-[var(--line)] pb-2 sm:col-span-2">
          <h2 className="font-display font-bold">Registration and links</h2>
          <p className="text-xs text-[var(--muted)]">Connect this event to its project, deadline, and sign-up details.</p>
        </div>

        {input("registration_url", "Registration link", "url")}
        {input("reference_url", "Reference link", "url")}
        {input("banner_url", "Banner image link", "url")}

        <label className="block space-y-1.5 text-sm font-medium">
          <span>Deadline type</span>
          <select className="hf-input" name="deadline_type" defaultValue={event?.deadline_type ?? ""}>
            <option value="">Not a deadline</option>
            <option value="submission">Submission</option>
            <option value="registration">Registration</option>
          </select>
        </label>

        <label className="block space-y-1.5 text-sm font-medium">
          <span>Project</span>
          <select className="hf-input" name="project_id" defaultValue={event?.project_id ?? projectId ?? ""}>
            <option value="">None</option>
            {mine.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5 text-sm font-medium">
          <span>Target batch</span>
          <input
            className="hf-input"
            name="batch"
            defaultValue={aud.data?.find((a) => a.kind === "batch")?.value ?? ""}
          />
        </label>

        {input("registration_limit", "Places (blank = unlimited)", "number")}

        <div className="flex flex-wrap items-center gap-6 pt-1 sm:col-span-2">
          <label className="inline-flex items-center gap-2.5 text-sm font-medium">
            <input
              type="checkbox"
              name="requires_registration"
              defaultChecked={event?.requires_registration}
              className="h-4 w-4 accent-[var(--accent)]"
            />
            <span>Requires registration</span>
          </label>
          {admin.data && (
            <label className="inline-flex items-center gap-2.5 text-sm font-medium">
              <input
                type="checkbox"
                name="everyone"
                defaultChecked={aud.data?.some((a) => a.kind === "everyone")}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              <span>Remind everyone</span>
            </label>
          )}
        </div>

        <div className="border-t border-[var(--line)] pt-4 sm:col-span-2">
          <button type="submit" className="hf-btn-primary w-full py-2.5 sm:w-auto sm:px-6">
            Save event
          </button>
        </div>
      </form>
    </div>
  );
}
