import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const next = req.nextUrl.searchParams.get("next") === "/auth/reset" ? "/auth/reset" : "/dashboard";
  const error = code ? (await (await db()).auth.exchangeCodeForSession(code)).error : null;
  const reason = error?.message ?? req.nextUrl.searchParams.get("error_description") ?? "No code received";
  const ok = code && !error;
  return NextResponse.redirect(new URL(ok ? next : "/auth/login?msg=" + encodeURIComponent(reason), req.url));
}
