import Link from "next/link";
import { ArrowRight, Bell, CalendarDays, FolderKanban, Users } from "lucide-react";

const coreTeam = [
  "Jason Yaasiel",
  "Titus Senthilkumaran",
  "Janarthani Krishna",
  "Akshitha Vengadesan",
  "Leenus Flaming",
] as const;

const features = [
  {
    icon: CalendarDays,
    title: "Find your next event",
    description: "Discover what’s happening and keep upcoming dates close.",
  },
  {
    icon: FolderKanban,
    title: "Move projects forward",
    description: "Coordinate work and keep track of important deadlines.",
  },
  {
    icon: Bell,
    title: "Stay in the loop",
    description: "Catch community announcements and timely reminders.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 sm:space-y-8">
      <header className="relative overflow-hidden rounded-2xl border border-[var(--line)] bg-gradient-to-br from-[var(--soft)] via-[var(--card)] to-[var(--card-muted)] p-6 shadow-sm sm:p-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-12 h-48 w-48 rounded-full bg-[var(--soft)] blur-3xl"
        />
        <div className="relative max-w-2xl">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/25 bg-[var(--soft)] px-3 py-1 text-xs font-semibold text-[var(--soft-fg)]">
            <span className="hex h-3 w-3 bg-gradient-to-br from-[var(--accent)] to-[var(--accent-2)]" />
            Everything happening. Everyone connected.
          </span>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Meet <span className="text-[var(--soft-fg)]">HiveFive</span>
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--muted)] sm:text-base">
            Your community, all in one place. Discover events, keep projects moving, and never miss an important update.
          </p>
          <Link href="/events" className="hf-btn-primary mt-6">
            Explore events
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <section aria-labelledby="platform-heading" className="space-y-4">
        <div>
          <h2 id="platform-heading" className="font-display text-xl font-bold tracking-tight">
            A little less scattered, a lot more connected
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">The tools your community needs to stay in sync.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {features.map(({ icon: Icon, title, description }) => (
            <article
              key={title}
              className="hf-card group p-5 transition duration-200 hover:-translate-y-1 hover:border-[var(--accent)]/50 hover:shadow-lg"
            >
              <span className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--soft)] text-[var(--soft-fg)] transition duration-200 group-hover:scale-105">
                <Icon size={20} aria-hidden="true" />
              </span>
              <h3 className="font-display font-bold">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="hf-card space-y-5 p-5 sm:p-6">
        <div>
          <h2 className="font-display flex items-center gap-2 text-lg font-bold">
            <Users size={18} className="text-[var(--accent)]" aria-hidden="true" />
            Built by our community
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">Meet the core team behind HiveFive.</p>
        </div>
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
                className="group flex items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--card-muted)]/50 p-3.5 transition duration-200 hover:-translate-y-0.5 hover:border-[var(--accent)]/40 hover:bg-[var(--card-muted)]"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--soft)] text-xs font-bold text-[var(--soft-fg)] transition duration-200 group-hover:scale-105">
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

      <footer className="flex flex-col items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--card-muted)]/40 px-5 py-4 text-center text-sm sm:flex-row sm:text-left">
        <p className="font-medium text-[var(--fg)]">© {new Date().getFullYear()} HiveFive</p>
        <p className="text-[var(--muted)]">Made for communities that thrive together.</p>
      </footer>
    </div>
  );
}
