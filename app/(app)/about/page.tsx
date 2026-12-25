import { Info, Users } from "lucide-react";

const coreTeam = [
  "Jason Yaasiel",
  "Titus Senthilkumaran",
  "Janarthani Krishna",
  "Akshitha Vengadesan",
  "Leenus Flaming",
] as const;

export default function AboutPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">About HiveFive</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Learn more about the platform and the core team behind it.
        </p>
      </header>

      <section className="hf-card space-y-3 p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <span className="hex h-6 w-7 shrink-0 bg-amber-400" />
          <h2 className="font-display flex items-center gap-2 text-lg font-bold">
            <Info size={18} className="text-amber-500" />
            What is HiveFive?
          </h2>
        </div>
        <p className="text-sm leading-relaxed text-[var(--fg)]/90 sm:text-[15px]">
          HiveFive is a centralized hub for discovering events, tracking upcoming deadlines, coordinating projects,
          and staying up to date with community announcements and reminders.
        </p>
      </section>

      <section className="hf-card space-y-4 p-5 sm:p-6">
        <h2 className="font-display flex items-center gap-2 text-lg font-bold">
          <Users size={18} className="text-amber-500" />
          Core Team
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {coreTeam.map((name) => {
            const initials = name
              .split(" ")
              .filter(Boolean)
              .slice(0, 2)
              .map((part) => part[0]?.toUpperCase())
              .join("");

            return (
              <li
                key={name}
                className="flex items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--card-muted)]/50 p-3.5"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-400/20 text-xs font-bold text-amber-600 dark:text-amber-300">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{name}</p>
                  <p className="text-xs text-[var(--muted)]">Core Team Member</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <footer className="hf-card p-5 text-center text-sm text-[var(--muted)]">
        <p className="font-medium text-[var(--fg)]">© {new Date().getFullYear()} HiveFive. All rights reserved.</p>
      </footer>
    </div>
  );
}
