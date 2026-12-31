import { db, getUser } from "@/lib/supabase";
import { savePreferences } from "../notifications/actions";
import DeleteAccount from "./delete-account";

export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const [supabase, user] = await Promise.all([db(), getUser()]);
  const uid = user!.id;
  const { data: p } = await supabase.from("notification_preferences").select("*").eq("user_id", uid).single();
  const { msg } = await searchParams;
  const messageIsError = !!msg && msg !== "Saved.";
  const box = (name: string, label: string, on: boolean, value?: number) =>
    <label key={label} className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors duration-150 hover:bg-[var(--card-muted)]">
      <input className="h-4 w-4 accent-[var(--accent)]" type="checkbox" name={name} value={value} defaultChecked={on} />
      <span>{label}</span>
    </label>;
  return (
    <div className="max-w-3xl space-y-8">
      <header className="space-y-2">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[var(--soft-fg)]">Your account</p>
        <h1 className="font-display text-3xl font-bold">Settings</h1>
        <p className="max-w-2xl opacity-70">Manage the updates you receive and your account preferences.</p>
      </header>

      {msg && (
        <p
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            messageIsError
              ? "border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300"
              : "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          }`}
          role={messageIsError ? "alert" : "status"}
        >
          {msg}
        </p>
      )}

      <form action={savePreferences} className="hf-card overflow-hidden">
        <div className="border-b border-[var(--line)] px-5 py-4 sm:px-6">
          <h2 className="font-display text-xl font-bold">Notifications</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">Choose which updates HiveFive sends you.</p>
        </div>
        <div className="space-y-1 p-3 sm:p-4">
          {box("email_reminders", "Email reminders", p?.email_reminders)}
          <fieldset className="ml-3 border-l-2 border-[var(--accent)]/50 pl-3 sm:ml-7">
            <legend className="px-2 text-sm font-medium text-[var(--muted)]">Remind me</legend>
            {[[2, "2 days before"], [1, "1 day before"], [0, "On the day"]].map(([v, l]) =>
              box("days", l as string, p?.reminder_days.includes(v), v as number))}
          </fieldset>
          {box("project_updates", "New events in my projects", p?.project_updates)}
          {box("announcements", "General announcements", p?.announcements)}
        </div>
        <div className="border-t border-[var(--line)] px-5 py-4 sm:px-6">
          <button className="hf-btn-primary px-4 py-2.5">Save preferences</button>
        </div>
      </form>

      <section aria-labelledby="account-deletion-heading" className="hf-card overflow-hidden border-red-500/30 bg-red-500/[0.03]">
        <div className="border-b border-red-500/20 px-5 py-4 sm:px-6">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-red-700 dark:text-red-300">Danger zone</p>
          <h2 id="account-deletion-heading" className="mt-1 font-display text-xl font-bold">Delete account</h2>
        </div>
        <div className="space-y-4 p-5 sm:p-6">
          <p className="max-w-2xl text-sm text-[var(--muted)]">
            Permanently delete your account and personal data. Your profile, registrations, bookmarks, and tasks will be removed.
            Events you created will remain, but will no longer be linked to your account. This cannot be undone.
          </p>
          <DeleteAccount />
        </div>
      </section>
    </div>
  );
}
