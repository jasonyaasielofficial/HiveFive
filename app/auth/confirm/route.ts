import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const next = req.nextUrl.searchParams.get("next") === "/auth/reset" ? "/auth/reset" : "/dashboard";
  const ok = code && !(await (await db()).auth.exchangeCodeForSession(code)).error;
  return NextResponse.redirect(new URL(ok ? next : "/auth/login?msg=That+link+has+expired.+Request+a+new+one.", req.url));
}
