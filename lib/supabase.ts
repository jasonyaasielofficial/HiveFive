import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";

export const db = cache(async () => {
  const jar = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list: { name: string; value: string; options: CookieOptions }[]) => {
        try {
          list.forEach((c) => jar.set(c.name, c.value, c.options));
        } catch {} // read-only during page render
      },
    },
  });
});

export const getUser = cache(async () => {
  const supabase = await db();
  const { data } = await supabase.auth.getUser();
  return data.user;
});
