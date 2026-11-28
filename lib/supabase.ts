import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/** Auth-aware client tied to the visitor's cookies (used only for sign-in state). */
export async function authClient() {
  const store = await cookies();
  return createServerClient(URL, ANON, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Called from a Server Component; the proxy refreshes the session instead.
        }
      },
    },
  });
}

/** Plain client (no visitor session) for public reads and secret-checked RPCs. Server-only. */
export function db() {
  return createClient(URL, ANON, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Call one of the app_* database functions, which require the server-only APP_SECRET. */
export async function rpc<T = unknown>(fn: string, args: Record<string, unknown> = {}) {
  const { data, error } = await db().rpc(fn, { p_secret: process.env.APP_SECRET, ...args });
  if (error) throw Object.assign(new Error(error.message), { code: error.code });
  return data as T;
}

export async function currentUser() {
  const sb = await authClient();
  const { data } = await sb.auth.getUser();
  return data.user ?? null;
}

export function isAdmin(email?: string | null) {
  if (!email) return false;
  const admins = (process.env.ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return admins.includes(email.toLowerCase());
}
