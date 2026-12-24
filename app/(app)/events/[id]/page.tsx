import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/supabase";
import { allEvents, today, when } from "@/lib/events";
import { toggleMute } from "../../notifications/actions";
import { attach, bookmark } from "../../extra-actions";
import { changeEvent, register } from "../actions";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string }> }) {
  const { id } = await params;
  const { msg } = await searchParams;
  const e = (await allEvents()).find((x) => x.id === id);
  if (!e) notFound();
  const supabase = await db();
  const uid = (await supabase.auth.getUser()).data.user!.id;
  const [{ data: admin }, logs, people] = await Promise.all([
    supabase.rpc("is_admin"),
    supabase.from("activity_logs").select("*").eq("entity_id", id).order("created_at", { ascending: false }),
    supabase.from("member_directory").select("id,full_name"),
  ]);
  const left = e.start_date ? Math.round((Date.parse((e.deadline_type && e.end_date) || e.start_date) - Date.parse(today())) / 86400000) : -1;
  const [regs, counts] = await Promise.all([
    supabase.from("event_registrations").select("user_id").eq("event_id", id).eq("status", "registered"),
    supabase.rpc("registration_counts")]);
  const count = (counts.data as { event_id: string; n: number }[] | null)?.find((c) => c.event_id === id)?.n ?? 0;
  const joined = regs.data?.some((r) => r.user_id === uid);
  const [mark, files] = await Promise.all([
    supabase.from("event_bookmarks").select("event_id").eq("event_id", id).eq("user_id", uid),
    supabase.from("event_attachments").select("*").eq("event_id", id)]);
  const links = await Promise.all((files.data ?? []).map(async (f) => ({ ...f,
    url: (await supabase.storage.from("attachments").createSignedUrl(f.file_path, 3600, { download: f.file_name })).data?.signedUrl })));
  const marked = !!mark.data?.length;
  const changed = (a: Record<string, unknown> | null, b: Record<string, unknown> | null) =>
    a && b ? Object.keys(b).filter((k) => k !== "updated_at" && a[k] !== b[k]).join(", ") : "";
  const btn = (label: string, action: "published" | "cancelled" | "archived" | "delete") =>
    <form action={changeEvent.bind(null, id, action)}><button className="underline">{label}</button></form>;
  return (
    <article className="max-w-2xl space-y-3">
      {msg && <p role="status" className="rounded-lg bg-amber-400/20 p-3">{msg}</p>}
      {e.banner_url && <img src={e.banner_url} alt="" className="max-h-56 w-full rounded-xl object-cover" />}
      <h1 className="font-display text-3xl font-bold">{e.title}</h1>
      <p><span style={{ color: e.event_categories.color }}>● </span>{e.event_categories.name}{e.projects && `, ${e.projects.name}`}{e.status !== "published" && ` (${e.status})`}</p>
      <p className="font-semibold">{when(e)}{left >= 0 && `, ${left === 0 ? "today" : `${left} days left`}`}</p>
      {e.venue && <p>Venue: {e.venue}</p>}{e.organizer && <p>Organizer: {e.organizer}</p>}
      <p className="whitespace-pre-wrap">{e.description}</p>
      <p className="flex flex-wrap gap-4 underline">
        {e.registration_url && <a href={e.registration_url} target="_blank" rel="noreferrer">Register</a>}
        {e.reference_url && <a href={e.reference_url} target="_blank" rel="noreferrer">More information</a>}
        {e.start_date && <a href={`/events/ics?id=${id}`}>Add to my calendar</a>}
      </p>
      <form action={bookmark.bind(null, id, !marked)}><button className="underline">{marked ? "Remove bookmark" : "Bookmark"}</button></form>
      {links.map((f) => <p key={f.id}><a className="underline" href={f.url}>{f.file_name}</a></p>)}
      {(admin || e.created_by === uid) && <form action={attach.bind(null, id)}><input type="file" name="file" required aria-label="Attachment" /><button className="underline">Attach file (up to 4 MB)</button></form>}
      {e.requires_registration && e.status === "published" && (
        <div><p>{count} registered{e.registration_limit && ` of ${e.registration_limit} places`}</p>
          <form action={register.bind(null, id, joined ? "cancelled" : "registered")}><button className="rounded-lg bg-amber-400 px-4 py-2 font-semibold text-black">{joined ? "Cancel registration" : "Register me"}</button></form></div>)}
      {(admin || e.created_by === uid) && !!regs.data?.length && <details><summary className="cursor-pointer underline">Participants</summary>
        <ul>{regs.data.map((r) => <li key={r.user_id}>{people.data?.find((p) => p.id === r.user_id)?.full_name || "Unnamed member"}</li>)}</ul></details>}
      {(admin || (e.created_by === uid && e.status !== "archived")) && (
        <div className="flex flex-wrap items-start gap-4 border-t border-current/10 pt-3">
          <Link href={`/events/${id}/edit`} className="underline">Edit</Link>
          {e.status === "published" ? btn("Cancel event", "cancelled") : btn("Publish", "published")}
          {admin && e.status !== "archived" && btn("Archive", "archived")}
          <details><summary className="cursor-pointer text-red-500">Delete</summary>{btn("Yes, delete permanently", "delete")}</details>
        </div>)}
      <form action={toggleMute.bind(null, id)}><button className="underline">Turn reminders for this event off or on</button></form>
      <h2 className="font-display text-xl font-bold pt-4">History</h2>
      <ul className="text-sm">{logs.data?.map((l) => <li key={l.id}>
        {new Date(l.created_at).toLocaleString("en-GB", { timeZone: "Asia/Colombo" })}: {people.data?.find((p) => p.id === l.actor_id)?.full_name || (l.actor_id ? "A member" : "Calendar import")}, {l.action} {changed(l.old_data, l.new_data)}</li>)}</ul>
    </article>
  );
}
