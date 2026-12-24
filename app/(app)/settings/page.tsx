import { db } from "@/lib/supabase";
import { savePreferences } from "../notifications/actions";

export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const supabase = await db();
  const uid = (await supabase.auth.getUser()).data.user!.id;
  const { data: p } = await supabase.from("notification_preferences").select("*").eq("user_id", uid).single();
  const { msg } = await searchParams;
  const box = (name: string, label: string, on: boolean, value?: number) =>
    <label key={label} className="block py-1"><input type="checkbox" name={name} value={value} defaultChecked={on} /> {label}</label>;
  return (
    <form action={savePreferences}>
      <h1 className="font-display mb-3 text-3xl font-bold">Notification settings</h1>
      {msg && <p role="status">{msg}</p>}
      {box("email_reminders", "Email reminders", p?.email_reminders)}
      <fieldset className="ml-6">{[[2, "2 days before"], [1, "1 day before"], [0, "On the day"]].map(([v, l]) => box("days", l as string, p?.reminder_days.includes(v), v as number))}</fieldset>
      {box("project_updates", "New events in my projects", p?.project_updates)}
      {box("announcements", "General announcements", p?.announcements)}
      <button className="mt-3 rounded-lg bg-amber-400 px-4 py-2 font-semibold text-black">Save settings</button>
    </form>
  );
}
