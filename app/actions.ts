"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { authClient, currentUser, isAdmin } from "@/lib/supabase";
import { checkBracketName } from "@/lib/nameFilter";
import { GAMES, isLocked, validatePicks } from "@/lib/tournament";
import { syncScoresIfStale, upsertBracket, updateGames } from "@/lib/data";

type FormState = { ok: boolean; message: string };

async function siteUrl() {
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host");
  const proto = h.get("x-forwarded-proto") || "https";
  return process.env.NEXT_PUBLIC_SITE_URL || `${proto}://${host}`;
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") || "").trim();
  const password = String(form.get("password") || "");
  const sb = await authClient();
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, message: "Wrong email or password." };
  redirect("/bracket");
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") || "").trim();
  const password = String(form.get("password") || "");
  if (password.length < 8) return { ok: false, message: "Use a password of at least 8 characters." };
  const sb = await authClient();
  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${await siteUrl()}/auth/callback?next=/bracket` },
  });
  if (error) return { ok: false, message: error.message };
  if (!data.session) return { ok: true, message: "Check your email to confirm your account, then sign in." };
  redirect("/bracket");
}

export async function sendReset(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") || "").trim();
  const sb = await authClient();
  await sb.auth.resetPasswordForEmail(email, {
    redirectTo: `${await siteUrl()}/auth/callback?next=/account/password`,
  });
  return { ok: true, message: "If that email has an account, a reset link is on its way." };
}

export async function updatePassword(_: FormState, form: FormData): Promise<FormState> {
  const password = String(form.get("password") || "");
  if (password.length < 8) return { ok: false, message: "Use a password of at least 8 characters." };
  const sb = await authClient();
  const { error } = await sb.auth.updateUser({ password });
  if (error) return { ok: false, message: error.message };
  return { ok: true, message: "Password updated." };
}

export async function signOut() {
  const sb = await authClient();
  await sb.auth.signOut();
  redirect("/");
}

export async function saveBracket(_: FormState, form: FormData): Promise<FormState> {
  const user = await currentUser();
  if (!user?.email) return { ok: false, message: "Please sign in again." };
  if (isLocked()) return { ok: false, message: "Brackets are locked. The first game has started." };

  const nameCheck = checkBracketName(String(form.get("name") || ""));
  if (nameCheck.error) return { ok: false, message: nameCheck.error };

  let raw: unknown;
  try {
    raw = JSON.parse(String(form.get("picks") || "{}"));
  } catch {
    return { ok: false, message: "Something went wrong reading your picks." };
  }
  const { picks, error } = validatePicks(raw);
  if (error) return { ok: false, message: error };

  let dbError: { code?: string; message: string } | null = null;
  try {
    await upsertBracket({ user_id: user.id, email: user.email, name: nameCheck.name!, picks: picks! });
  } catch (e) {
    dbError = e as { code?: string; message: string };
  }
  if (dbError) {
    console.error("saveBracket failed", dbError);
    if (dbError.code === "23505" && /name/.test(dbError.message))
      return { ok: false, message: "Someone already has that bracket name. Try another." };
    if (dbError.code === "23505") return { ok: false, message: "There's already a bracket for this email." };
    return { ok: false, message: "Couldn't save your bracket. Please try again." };
  }
  revalidatePath("/bracket");
  return { ok: true, message: "Saved! 🌊 You can keep tweaking until the first game starts." };
}

// ---------- Admin ----------

async function requireAdmin() {
  const user = await currentUser();
  if (!isAdmin(user?.email)) throw new Error("Not allowed");
}

export async function adminSaveGame(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  if (!GAMES.some((g) => g.id === id)) return;
  const manual = form.get("manual") === "on";
  const status = String(form.get("status"));
  const teamA = String(form.get("teamA") || "");
  const teamB = String(form.get("teamB") || "");
  const sa = form.get("scoreA") === "" ? null : Number(form.get("scoreA"));
  const sb = form.get("scoreB") === "" ? null : Number(form.get("scoreB"));
  const scores: Record<string, number> = {};
  if (teamA && sa != null && Number.isFinite(sa)) scores[teamA] = sa;
  if (teamB && sb != null && Number.isFinite(sb)) scores[teamB] = sb;
  let winner: string | null = null;
  if (status === "final") {
    const w = String(form.get("winner") || "");
    winner = w || (sa != null && sb != null && sa !== sb ? (sa > sb ? teamA : teamB) : null);
  }
  const st = (["pre", "live", "final"].includes(status) ? status : "pre") as "pre" | "live" | "final";
  await updateGames([{ id, status: st, scores, winner, manual }]);
  revalidatePath("/", "layout");
}

export async function adminSyncNow() {
  await requireAdmin();
  await syncScoresIfStale(true);
  revalidatePath("/", "layout");
}
