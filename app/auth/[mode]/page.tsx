import Link from "next/link";
import { notFound } from "next/navigation";
import { authenticate } from "@/app/actions";

const modes: Record<string, [string, string]> = {
  login: ["Log in to HiveFive", "Log in"], register: ["Create your account", "Create account"],
  forgot: ["Reset your password", "Send reset link"], reset: ["Choose a new password", "Save password"],
};
const field = "w-full rounded-lg border border-current/20 bg-transparent px-3 py-2";

export default async function Page({ params, searchParams }: { params: Promise<{ mode: string }>; searchParams: Promise<{ msg?: string }> }) {
  const { mode } = await params;
  if (!modes[mode]) notFound();
  const { msg } = await searchParams;
  const [title, button] = modes[mode];
  return (
    <main className="mx-auto max-w-sm space-y-4 px-6 py-20">
      <h1 className="font-display text-3xl font-bold">{title}</h1>
      {msg && <p role="status" className="rounded-lg bg-amber-400/20 p-3 text-sm">{msg}</p>}
      <form action={authenticate.bind(null, mode)} className="space-y-3">
        {mode === "register" && <input className={field} name="name" placeholder="Full name" aria-label="Full name" required maxLength={100} />}
        {mode !== "reset" && <input className={field} name="email" type="email" placeholder="Email" aria-label="Email" required />}
        {mode !== "forgot" && <input className={field} name="password" type="password" placeholder="Password" aria-label="Password" required />}
        <button className="w-full rounded-lg bg-amber-400 py-2 font-semibold text-black">{button}</button>
      </form>
      <nav className="flex justify-between text-sm underline">
        {mode === "login" ? <><Link href="/auth/register">Create account</Link><Link href="/auth/forgot">Forgot password?</Link></>
          : <Link href="/auth/login">Back to log in</Link>}
      </nav>
    </main>
  );
}
