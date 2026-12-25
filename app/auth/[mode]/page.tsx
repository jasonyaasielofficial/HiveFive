import Link from "next/link";
import { notFound } from "next/navigation";
import { authenticate } from "@/app/actions";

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
            <span className="hex h-8 w-9 bg-amber-400" />
            <span className="font-display text-2xl font-bold tracking-tight">HiveFive</span>
          </div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">{title}</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">{subtitle}</p>
        </div>

        <div className="hf-card p-6 sm:p-8">
          {msg && (
            <p role="status" className="mb-4 rounded-xl border border-amber-400/40 bg-amber-400/15 px-4 py-3 text-sm font-medium">
              {msg}
            </p>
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
      </div>
    </main>
  );
}
