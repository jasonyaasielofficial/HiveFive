import Link from "next/link";
import { ArrowRight, Bell, CalendarDays, FolderKanban, Users } from "lucide-react";

const coreTeam: { name: string; linkedin?: string }[] = [
  { name: "Jason Yaasiel", linkedin: "https://www.linkedin.com/in/jasonyaasiel" },
  { name: "Titus Senthilkumaran", linkedin: "https://www.linkedin.com/in/titus-senthilkumaran/" },
  { name: "Janarthani Krishna", linkedin: "https://www.linkedin.com/in/janarthani-krishna-b532293b9/" },
  { name: "Akshitha Vengadesan", linkedin: "https://www.linkedin.com/in/akshitha-vengadesan-626531342/" },
  { name: "Leenus Flaming", linkedin: "https://www.linkedin.com/in/leenus-flaming-6688ab344/" },
];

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
          {coreTeam.map(({ name, linkedin }) => {
            const initials = name
              .split(" ")
              .filter(Boolean)
              .slice(0, 2)
              .map((part) => part[0]?.toUpperCase())
              .join("");

            return (
              <li
                key={name}
                className="group flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--card-muted)]/50 p-3.5 transition duration-200 hover:-translate-y-0.5 hover:border-[var(--accent)]/40 hover:bg-[var(--card-muted)]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--soft)] text-xs font-bold text-[var(--soft-fg)] transition duration-200 group-hover:scale-105">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{name}</p>
                    <p className="text-xs text-[var(--muted)]">Core Team Member</p>
                  </div>
                </div>
                {linkedin && (
                  <a
                    href={linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${name} on LinkedIn`}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--card)] px-2.5 py-1 text-xs font-semibold text-[var(--fg)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current text-[#0A66C2]">
                      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                    </svg>
                    LinkedIn
                  </a>
                )}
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
