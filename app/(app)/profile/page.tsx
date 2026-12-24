import Link from "next/link";
import { db } from "@/lib/supabase";
import { allEvents } from "@/lib/events";
import { saveProfile } from "../extra-actions";
export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const s = await db();
  const user = (await s.auth.getUser()).data.user!;
  const [{ data: p }, events] = await Promise.all([s.from("profiles").select("*").eq("id", user.id).single(), allEvents()]);
  const field = (name: string, label: string, required = false) => <label className="block">{label}
    <input className="block w-full rounded-lg border border-current/20 bg-transparent px-3 py-2" name={name} defaultValue={p?.[name] ?? ""} required={required} /></label>;
  return (
    <div className="max-w-md space-y-3">
      <h1 className="font-display text-3xl font-bold">Profile</h1>
      <p role="status">{(await searchParams).msg}</p>
      {p?.avatar_url && <img src={p.avatar_url} alt="Your profile picture" className="h-20 w-20 rounded-full object-cover" />}
      <p className="text-sm">{user.email}, joined {p?.created_at.slice(0, 10)}, {p?.status}</p>
      <form action={saveProfile} className="space-y-3">{field("full_name", "Full name", true)}{field("phone", "Phone")}{field("batch", "Batch")}
        <label className="block">Picture (up to 2 MB)<input type="file" name="avatar" accept="image/png,image/jpeg,image/webp" className="block" /></label>
        <button className="rounded-lg bg-amber-400 px-4 py-2 font-semibold text-black">Save profile</button></form>
      <p className="flex gap-4 underline"><Link href="/projects">My projects</Link><Link href="/registrations">My registrations</Link></p>
      <h2 className="font-display font-bold">Events I created</h2>
      <ul>{events.filter((e) => e.created_by === user.id).map((e) => <li key={e.id}><Link className="underline" href={`/events/${e.id}`}>{e.title}</Link></li>)}</ul>
    </div>
  );
}
