import {
  ArrowRight,
  Bell,
  Calendar,
  CalendarDays,
  CheckSquare,
  Code2,
  FolderKanban,
  LayoutDashboard,
  Lightbulb,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";

const coreTeam = [
  { name: "Jason Yaasiel", linkedin: "https://www.linkedin.com/in/jasonyaasiel" },
  { name: "Titus Senthilkumaran", linkedin: "https://www.linkedin.com/in/titus-senthilkumaran/" },
  { name: "Janarthani Krishna", linkedin: "https://www.linkedin.com/in/janarthani-krishna-b532293b9/" },
  { name: "Akshitha Vengadesan", linkedin: "https://www.linkedin.com/in/akshitha-vengadesan-626531342/" },
  { name: "Leenus Flaming", linkedin: "https://www.linkedin.com/in/leenus-flaming-6688ab344/" },
];

const features = [
  {
    icon: LayoutDashboard,
    title: "Dashboard",
    description: "An at-a-glance home for activities and important updates.",
    size: "lg:col-span-2",
  },
  {
    icon: FolderKanban,
    title: "Projects",
    description: "Organize work and keep projects moving together.",
    size: "",
  },
  {
    icon: CalendarDays,
    title: "Events",
    description: "Keep upcoming plans and events in view.",
    size: "",
  },
  {
    icon: Calendar,
    title: "Calendar",
    description: "Bring important dates and deadlines together.",
    size: "",
  },
  {
    icon: CheckSquare,
    title: "Tasks",
    description: "Keep responsibilities clear and organized.",
    size: "",
  },
  {
    icon: Bell,
    title: "Notifications",
    description: "Stay up to date on the things that matter.",
    size: "",
  },
  {
    icon: Code2,
    title: "Coding Challenge",
    description: "Track individual learning and coding progress.",
    size: "lg:col-span-2",
  },
];

const values = [
  {
    icon: Users,
    title: "Teamwork",
    description: "Working together makes ideas stronger.",
  },
  {
    icon: ShieldCheck,
    title: "Responsibility",
    description: "Taking ownership of what we build.",
  },
  {
    icon: Lightbulb,
    title: "Innovation",
    description: "Finding better ways to work.",
  },
  {
    icon: TrendingUp,
    title: "Growth",
    description: "Learning and improving together.",
  },
];

const workspaceModules = [
  { icon: FolderKanban, label: "Projects" },
  { icon: CalendarDays, label: "Events" },
  { icon: CheckSquare, label: "Tasks" },
  { icon: Calendar, label: "Calendar" },
];

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-14 pb-4 sm:space-y-20">
      <header className="relative isolate overflow-hidden rounded-[2rem] border border-[var(--line)] bg-gradient-to-br from-[var(--card)] via-[var(--card-muted)] to-[var(--soft)] p-6 shadow-xl shadow-[var(--accent)]/5 sm:p-9 lg:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 -z-10 h-80 w-80 rounded-full bg-[var(--accent)]/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 left-1/3 -z-10 h-72 w-72 rounded-full bg-[#ffb000]/10 blur-3xl"
        />

        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
          <div className="min-w-0">
            <div className="mb-6 inline-flex max-w-full items-center gap-2 rounded-full border border-[var(--accent)]/25 bg-[var(--glass)] px-3.5 py-1.5 text-xs font-semibold text-[var(--soft-fg)] shadow-sm backdrop-blur">
              <span className="hex h-3.5 w-3.5 shrink-0 bg-[#ffb000]" aria-hidden="true" />
              Made for five. Built to move together.
            </div>
            <h1 className="font-display max-w-2xl text-4xl font-bold leading-[1.04] tracking-[-0.045em] sm:text-5xl lg:text-6xl">
              <span className="hf-char block">Five People.</span>
              <span className="hf-char block text-[var(--soft-fg)] [animation-delay:100ms]">One Vision.</span>
              <span className="hf-char block [animation-delay:200ms]">One Platform.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-[var(--muted)] sm:text-lg">
              What started with the need to stay organized became a shared digital space to bring our projects, events,
              responsibilities and ideas together.
            </p>
            <p className="mt-3 text-sm font-semibold tracking-wide text-[var(--fg)]">
              Everything happening. Everyone connected.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#story" className="hf-btn-primary">
                Discover Our Story
                <ArrowRight size={16} aria-hidden="true" />
              </a>
              <a href="#team" className="hf-btn-secondary">
                Meet the Five
                <Users size={16} aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-lg min-w-0">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-4 rounded-[2rem] border border-[var(--accent)]/15 sm:-inset-5"
            />
            <div className="hf-glass relative overflow-hidden rounded-[1.6rem] p-4 shadow-2xl shadow-[var(--accent)]/10 sm:p-5">
              <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] pb-4">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="hex h-5 w-6 shrink-0 bg-[#ffb000]" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="font-display truncate text-sm font-bold">HiveFive</p>
                    <p className="text-[11px] text-[var(--muted)]">Our shared workspace</p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-[var(--accent)]/20 bg-[var(--soft)] px-2.5 py-1 text-[10px] font-semibold text-[var(--soft-fg)]">
                  Built around five
                </span>
              </div>

              <div className="py-5">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[var(--muted)]">One place to stay in sync</p>
                    <p className="font-display mt-1 text-xl font-bold tracking-tight sm:text-2xl">
                      Our day, together.
                    </p>
                  </div>
                  <Sparkles className="mb-1 shrink-0 text-[var(--accent)]" size={20} aria-hidden="true" />
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  {workspaceModules.map(({ icon: Icon, label }) => (
                    <div
                      key={label}
                      className="flex min-w-0 items-center gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--card)]/75 p-3 transition duration-200 hover:-translate-y-0.5 hover:border-[var(--accent)]/35"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--soft)] text-[var(--soft-fg)]">
                        <Icon size={16} aria-hidden="true" />
                      </span>
                      <span className="truncate text-xs font-semibold sm:text-sm">{label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--card-muted)]/60 px-3.5 py-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold">Five people, connected</p>
                  <p className="mt-0.5 text-[11px] text-[var(--muted)]">Projects, plans and ideas in one place</p>
                </div>
                <ul
                  aria-label="The five core HiveFive members"
                  className="relative flex shrink-0 items-center -space-x-2"
                >
                  <span
                    aria-hidden="true"
                    className="absolute left-2 right-2 top-1/2 h-px -translate-y-1/2 bg-gradient-to-r from-[#ffb000]/80 via-[var(--accent)]/70 to-[var(--accent-2)]/80"
                  />
                  {coreTeam.map(({ name }, index) => (
                    <li
                      key={name}
                      className="hf-hex-float relative flex h-8 w-8 items-center justify-center rounded-full border-2 border-[var(--card)] bg-gradient-to-br from-[var(--accent)] to-[var(--highlight)] text-[9px] font-bold text-white shadow-sm"
                      style={{ animationDelay: `${index * 140}ms` }}
                    >
                      <span aria-hidden="true">
                        {name
                          .split(" ")
                          .filter(Boolean)
                          .map((part) => part[0]?.toUpperCase())
                          .join("")}
                      </span>
                      <span className="sr-only">{name}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <span
              aria-hidden="true"
              className="hex hf-hex-float absolute -right-2 top-8 h-5 w-6 bg-[#ffb000] shadow-lg shadow-[#ffb000]/30 sm:-right-7"
            />
            <span
              aria-hidden="true"
              className="hex hf-hex-float absolute -bottom-3 left-5 h-4 w-5 bg-[var(--accent)] [animation-delay:500ms] sm:-left-7"
            />
          </div>
        </div>
      </header>

      <section
        id="team"
        aria-labelledby="team-heading"
        className="scroll-mt-8 space-y-7 hf-fade-up [animation-timeline:view()] [animation-range:entry_0%_entry_35%]"
      >
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/20 bg-[var(--soft)] px-3 py-1 text-xs font-semibold text-[var(--soft-fg)]">
            <Users size={14} aria-hidden="true" />
            The people behind HiveFive
          </span>
          <h2 id="team-heading" className="font-display mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
            Five Individuals. One Shared Vision.
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[var(--muted)] sm:text-base">
            Different strengths, different perspectives, working together towards something meaningful.
          </p>
        </div>

        <ul className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {coreTeam.map(({ name, linkedin }, index) => {
            const initials = name
              .split(" ")
              .filter(Boolean)
              .slice(0, 2)
              .map((part) => part[0]?.toUpperCase())
              .join("");

            return (
              <li
                key={name}
                className="group hf-card relative flex min-w-0 flex-col p-4 transition duration-300 hover:-translate-y-1 hover:border-[var(--accent)]/40 hover:shadow-xl hover:shadow-[var(--accent)]/10 sm:p-5"
              >
                <div className="relative mb-4 flex h-32 items-center justify-center overflow-hidden rounded-xl border border-[var(--line)] bg-gradient-to-br from-[var(--soft)] via-[var(--card-muted)] to-[var(--card)] sm:h-36">
                  <span
                    aria-hidden="true"
                    className="absolute -right-5 -top-8 h-24 w-24 rounded-full bg-[var(--accent)]/10 blur-2xl transition duration-300 group-hover:bg-[var(--accent)]/20"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-8 -left-4 h-20 w-20 rounded-full bg-[#ffb000]/10 blur-2xl"
                  />
                  <span className="relative flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full bg-gradient-to-br from-[var(--accent)] to-[var(--highlight)] text-lg font-bold tracking-wide text-white shadow-lg shadow-[var(--accent)]/20 ring-4 ring-[var(--card)] transition duration-300 group-hover:scale-105">
                    {initials}
                  </span>
                  <span className="hex absolute bottom-3 right-3 h-3.5 w-4 bg-[#ffb000]" aria-hidden="true" />
                </div>
                <div className="flex min-h-16 flex-1 flex-col">
                  <h3 className="font-display text-base font-bold leading-snug tracking-tight sm:text-lg">{name}</h3>
                  <p className="mt-1 text-xs font-medium text-[var(--muted)]">Core Team Member</p>
                </div>
                <a
                  href={linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${name} on LinkedIn (opens in a new tab)`}
                  className="mt-4 inline-flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--line)] bg-[var(--card-muted)]/60 px-3 py-2 text-xs font-semibold transition hover:border-[var(--accent)]/40 hover:bg-[var(--soft)] hover:text-[var(--soft-fg)]"
                >
                  <span className="inline-flex items-center gap-2">
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[15px] w-[15px] fill-current text-[#0A66C2]">
                      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                    </svg>
                    LinkedIn
                  </span>
                  <ArrowRight
                    size={14}
                    className="text-[var(--muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--accent)]"
                    aria-hidden="true"
                  />
                </a>
              </li>
            );
          })}
        </ul>
      </section>

      <section
        id="story"
        aria-labelledby="story-heading"
        className="grid scroll-mt-8 items-stretch gap-5 hf-fade-up [animation-timeline:view()] [animation-range:entry_0%_entry_35%] lg:grid-cols-[0.9fr_1.1fr]"
      >
        <div className="relative isolate flex min-h-64 flex-col justify-between overflow-hidden rounded-3xl border border-[var(--line)] bg-gradient-to-br from-[var(--soft)] via-[var(--card)] to-[var(--card-muted)] p-6 sm:p-8">
          <span
            aria-hidden="true"
            className="hex absolute right-8 top-8 h-10 w-12 bg-[#ffb000]/80 shadow-lg shadow-[#ffb000]/20"
          />
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--soft-fg)]">The beginning</p>
            <h2 id="story-heading" className="font-display mt-4 max-w-sm text-3xl font-bold leading-tight tracking-tight">
              It Started With a Simple Idea.
            </h2>
          </div>
          <div className="mt-10 flex items-center gap-3">
            <div className="flex -space-x-2" aria-hidden="true">
              {coreTeam.map(({ name }) => (
                <span
                  key={name}
                  className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[var(--card)] bg-[var(--soft)] text-[10px] font-bold text-[var(--soft-fg)]"
                >
                  {name[0]}
                </span>
              ))}
            </div>
            <span className="text-xs font-medium text-[var(--muted)]">One shared space for the five of us</span>
          </div>
        </div>

        <div className="hf-card flex flex-col justify-center gap-5 p-6 sm:p-8">
          <p className="text-base leading-relaxed text-[var(--muted)] sm:text-lg">
            Managing multiple projects, events, deadlines and responsibilities can become complicated when information
            is scattered across different platforms.
          </p>
          <p className="text-base leading-relaxed text-[var(--muted)] sm:text-lg">
            We wanted one shared space where the five of us could organize our work, stay informed, coordinate activities
            and keep everything moving.
          </p>
          <div className="flex items-center gap-3 border-t border-[var(--line)] pt-5">
            <span className="hex flex h-8 w-9 shrink-0 items-center justify-center bg-[#ffb000]">
              <span className="text-[10px] font-black text-[#302100]">5</span>
            </span>
            <p className="font-display text-lg font-bold tracking-tight">
              That idea became <span className="text-[var(--soft-fg)]">HiveFive.</span>
            </p>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="features-heading"
        className="space-y-6 hf-fade-up [animation-timeline:view()] [animation-range:entry_0%_entry_35%]"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--soft-fg)]">Our shared toolkit</p>
            <h2 id="features-heading" className="font-display mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              What We Built
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[var(--muted)] sm:text-right">
            A thoughtful set of tools to keep our activities, plans and progress close.
          </p>
        </div>

        <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, description, size }) => (
            <article
              key={title}
              className={`hf-card group min-w-0 p-5 transition duration-300 hover:-translate-y-1 hover:border-[var(--accent)]/40 hover:shadow-lg hover:shadow-[var(--accent)]/5 sm:p-6 ${size}`}
            >
              <span className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--accent)]/10 bg-[var(--soft)] text-[var(--soft-fg)] transition duration-200 group-hover:scale-105 group-hover:border-[var(--accent)]/25">
                <Icon size={20} aria-hidden="true" />
              </span>
              <h3 className="font-display text-lg font-bold tracking-tight">{title}</h3>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--muted)]">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="values-heading"
        className="space-y-6 hf-fade-up [animation-timeline:view()] [animation-range:entry_0%_entry_35%]"
      >
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--soft-fg)]">How we work</p>
          <h2 id="values-heading" className="font-display mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Our Shared Values
          </h2>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {values.map(({ icon: Icon, title, description }) => (
            <li
              key={title}
              className="hf-card group p-5 transition duration-200 hover:-translate-y-1 hover:border-[var(--accent)]/35"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--soft)] text-[var(--soft-fg)] transition group-hover:scale-105">
                <Icon size={19} aria-hidden="true" />
              </span>
              <h3 className="font-display mt-4 font-bold">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">{description}</p>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="vision-heading"
        className="hf-glass relative isolate overflow-hidden rounded-3xl p-6 hf-fade-up [animation-timeline:view()] [animation-range:entry_0%_entry_35%] sm:p-9 lg:p-11"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-16 -z-10 h-56 w-56 rounded-full bg-[var(--accent)]/15 blur-3xl"
        />
        <div className="grid items-center gap-7 lg:grid-cols-[auto_1fr] lg:gap-10">
          <div className="relative mx-auto flex h-24 w-24 items-center justify-center sm:h-28 sm:w-28">
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-dashed border-[var(--accent)]/35"
            />
            <span className="hex hf-hex-float h-11 w-13 bg-[#ffb000] shadow-xl shadow-[#ffb000]/20" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--soft-fg)]">Where we&apos;re headed</p>
            <h2 id="vision-heading" className="font-display mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              More Than Just Managing Activities.
            </h2>
            <p className="mt-4 max-w-3xl text-base leading-relaxed text-[var(--muted)] sm:text-lg">
              Our vision is to create a simple, connected environment where ideas become projects, responsibilities
              become achievements and collaboration becomes easier.
            </p>
          </div>
        </div>
      </section>

      <footer className="relative isolate overflow-hidden rounded-[2rem] border border-[var(--accent)]/20 bg-gradient-to-br from-[var(--card)] via-[var(--soft)] to-[var(--card-muted)] px-6 py-10 text-center shadow-xl shadow-[var(--accent)]/5 sm:px-10 sm:py-14">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-24 h-64 w-64 rounded-full bg-[var(--accent)]/12 blur-3xl"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -right-16 h-72 w-72 rounded-full bg-[#ffb000]/10 blur-3xl"
        />
        <div className="relative mx-auto max-w-3xl">
          <div className="mb-6 inline-flex items-center gap-3 rounded-full border border-[var(--line)] bg-[var(--glass)] px-4 py-2 shadow-sm backdrop-blur">
            <span className="hex h-6 w-7 bg-[#ffb000]" aria-hidden="true" />
            <span className="font-display text-lg font-bold tracking-tight">HiveFive</span>
          </div>
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-5xl">
            Five Minds. Countless Possibilities.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[var(--muted)] sm:text-lg">
            Built together, improved together and moving forward together.
          </p>
          <p className="mt-7 text-sm font-semibold tracking-wide text-[var(--soft-fg)]">
            Everything happening. Everyone connected.
          </p>
        </div>
      </footer>
    </div>
  );
}
