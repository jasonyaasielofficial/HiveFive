import Link from "next/link";
import { notFound } from "next/navigation";
import { authenticate, signInWithGoogle } from "@/app/actions";

const adminLinkedIns = [
  { name: "Jason", href: "https://www.linkedin.com/in/jasonyaasiel" },
  { name: "Titus", href: "https://www.linkedin.com/in/titus-senthilkumaran/" },
] as const;

const modes: Record<string, [string, string, string]> = {
  login: ["Welcome back", "Sign in to your HiveFive account", "Log in"],
  register: ["Create your account", "Join HiveFive to track events and projects", "Create account"],
  forgot: ["Reset your password", "We’ll email you a password reset link", "Send reset link"],
  reset: ["Choose a new password", "Enter a new password for your account", "Save password"],
};

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ mode: string }>;
  searchParams: Promise<{ msg?: string }>;
}) {
  const { mode } = await params;
  if (!modes[mode]) notFound();
  const { msg } = await searchParams;
  const [title, subtitle, button] = modes[mode];

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex items-center gap-2.5">
            <span className="hex h-8 w-9 bg-gradient-to-br from-[var(--accent)] to-[var(--accent-2)]" />
            <span className="font-display text-2xl font-bold tracking-tight">HiveFive</span>
          </div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">{title}</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">{subtitle}</p>
        </div>

        <div className="hf-card p-6 sm:p-8">
          {msg && (
            <p role="status" className="mb-4 rounded-xl border border-[var(--accent)]/40 bg-[var(--soft)] px-4 py-3 text-sm font-medium text-[var(--soft-fg)]">
              {msg}
            </p>
          )}
          {(mode === "login" || mode === "register") && (
            <>
              <form action={signInWithGoogle}>
                <button type="submit" className="hf-btn-secondary w-full py-2.5 text-base">
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
                    <path fill="#4285F4" d="M21.35 12.2c0-.64-.06-1.26-.16-1.84H12v3.48h5.24a4.48 4.48 0 0 1-1.94 2.94v2.44h3.14c1.84-1.7 2.91-4.2 2.91-7.02Z"/>
                    <path fill="#34A853" d="M12 21.75c2.62 0 4.82-.87 6.44-2.53l-3.14-2.44c-.87.58-1.98.93-3.3.93-2.53 0-4.67-1.71-5.44-4.02H3.33v2.52A9.75 9.75 0 0 0 12 21.75Z"/>
                    <path fill="#FBBC05" d="M6.56 13.69A5.86 5.86 0 0 1 6.25 12c0-.59.11-1.16.31-1.69V7.79H3.33A9.75 9.75 0 0 0 2.25 12c0 1.52.36 2.96 1.08 4.21l3.23-2.52Z"/>
                    <path fill="#EA4335" d="M12 6.29c1.43 0 2.71.49 3.72 1.45l2.79-2.79A9.37 9.37 0 0 0 12 2.25a9.75 9.75 0 0 0-8.67 5.54l3.23 2.52C7.33 8 9.47 6.29 12 6.29Z"/>
                  </svg>
                  Continue with Google
                </button>
              </form>
              <div className="my-4 flex items-center gap-3" aria-hidden="true">
                <span className="h-px flex-1 bg-[var(--line)]" />
                <span className="text-xs text-[var(--muted)]">or</span>
                <span className="h-px flex-1 bg-[var(--line)]" />
              </div>
            </>
          )}
          <form action={authenticate.bind(null, mode)} className="space-y-4">
            {mode === "register" && (
              <label className="block space-y-1.5 text-sm font-medium">
                <span>Full name</span>
                <input className="hf-input" name="name" placeholder="Jane Doe" required maxLength={100} />
              </label>
            )}
            {mode !== "reset" && (
              <label className="block space-y-1.5 text-sm font-medium">
                <span>Email</span>
                <input className="hf-input" name="email" type="email" placeholder="you@example.com" required />
              </label>
            )}
            {mode !== "forgot" && (
              <label className="block space-y-1.5 text-sm font-medium">
                <span>Password</span>
                <input className="hf-input" name="password" type="password" placeholder="••••••••" required />
              </label>
            )}
            <button type="submit" className="hf-btn-primary w-full py-2.5 text-base">
              {button}
            </button>
          </form>
        </div>

        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-[var(--muted)]">
          {mode === "login" ? (
            <>
              <Link href="/auth/register" className="font-medium text-[var(--fg)] hover:underline">
                Create account
              </Link>
              <Link href="/auth/forgot" className="hover:text-[var(--fg)] hover:underline">
                Forgot password?
              </Link>
            </>
          ) : (
            <Link href="/auth/login" className="font-medium text-[var(--fg)] hover:underline">
              ← Back to log in
            </Link>
          )}
        </nav>

        {mode === "login" && (
          <div className="hf-card flex flex-wrap items-center justify-center gap-2.5 px-4 py-3 text-xs text-[var(--muted)]">
            <span className="font-medium">Admins on LinkedIn:</span>
            {adminLinkedIns.map((admin) => (
              <a
                key={admin.name}
                href={admin.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--card-muted)]/70 px-2.5 py-1 font-semibold text-[var(--fg)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current text-[#0A66C2]">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                </svg>
                {admin.name}
              </a>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
