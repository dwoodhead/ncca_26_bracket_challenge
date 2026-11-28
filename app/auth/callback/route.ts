import { NextResponse, type NextRequest } from "next/server";
import { authClient } from "@/lib/supabase";

// Handles links from Supabase emails (confirm sign-up, reset password).
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const nextParam = url.searchParams.get("next") || "/bracket";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/bracket";
  if (code) {
    const sb = await authClient();
    await sb.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(new URL(next, url.origin));
}
