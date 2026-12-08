import "server-only";
import { db, rpc } from "./supabase";
import { parseNcaaBracket } from "./ncaa.ts";
import { scoreBracket, type GameResult } from "./scoring.ts";
import { GAMES, NCAA_BRACKET_URL, shouldSync, type Picks } from "./tournament.ts";

export type BracketRow = {
  id: string;
  user_id: string;
  email: string;
  name: string;
  picks: Picks;
  created_at: string;
  updated_at: string;
};

export type GameRow = GameResult & { manual: boolean; updated_at: string };

export async function getResults(): Promise<Record<number, GameRow>> {
  const { data, error } = await db().from("games").select("*").order("id");
  if (error) throw error;
  return Object.fromEntries((data as GameRow[]).map((g) => [g.id, g]));
}

export async function listBrackets() {
  return (await rpc<BracketRow[]>("app_list_brackets")) ?? [];
}

export async function getBracketByUser(userId: string) {
  return (await listBrackets()).find((b) => b.user_id === userId) ?? null;
}

export async function getBracketById(id: string) {
  return (await listBrackets()).find((b) => b.id === id) ?? null;
}

export async function upsertBracket(b: { user_id: string; email: string; name: string; picks: Picks }) {
  await rpc("app_upsert_bracket", { p_user: b.user_id, p_email: b.email, p_name: b.name, p_picks: b.picks });
}

export async function updateGames(rows: Array<Omit<GameRow, "updated_at">>) {
  await rpc("app_update_games", { p_rows: rows });
}

const updateSync = (patch: Record<string, string | null>) => rpc("app_update_sync", { p_patch: patch });

export async function getLeaderboard() {
  const [results, data] = await Promise.all([getResults(), listBrackets()]);
  const rows = data.map((b) => ({
    id: b.id,
    name: b.name,
    ...scoreBracket(b.picks, results),
  }));
  // Tiebreakers: games with the winner right, then games with the goal difference right, then exact scores.
  const key = (r: (typeof rows)[number]) => [r.total, r.correctWinners, r.correctDiffs, r.exacts];
  rows.sort((a, b) => {
    const ka = key(a), kb = key(b);
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return kb[i] - ka[i];
    return a.name.localeCompare(b.name);
  });
  let rank = 0;
  return rows.map((r, i) => {
    if (i === 0 || key(r).join() !== key(rows[i - 1]).join()) rank = i + 1;
    return { ...r, rank };
  });
}


/**
 * Pull scores from ncaa.com at most every 30 minutes, and only during the tournament window
 * (first game on Dec 4 through Dec 6, 9 p.m. ET). If a game, usually the championship, is still
 * not final by then, keep pulling for up to a week until it is. Admins can force a pull any time.
 * Games an admin has marked "manual" are left alone.
 */
export async function syncScoresIfStale(force = false) {
  if (!force) {
    const [state, current] = await Promise.all([getSyncState(), getResults()]);
    const last = state?.last_attempt ? new Date(state.last_attempt).getTime() : 0;
    const allFinal = GAMES.every((g) => current[g.id]?.status === "final");
    if (!shouldSync(Date.now(), last, allFinal)) return { skipped: true };
  }
  await updateSync({ last_attempt: new Date().toISOString() });
  try {
    const res = await fetch(NCAA_BRACKET_URL, {
      headers: { "user-agent": "Mozilla/5.0 (bracket-challenge score sync)" },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Score source returned HTTP ${res.status}`);
    const parsed = parseNcaaBracket(await res.text());
    if (parsed.length === 0) throw new Error("Couldn't find any games on the score page.");
    const current = await getResults();
    const now = new Date().toISOString();
    const updates = parsed
      .filter((g) => !current[g.id]?.manual)
      .filter((g) => g.status !== "pre" || current[g.id]?.status === "pre")
      .map((g) => ({ id: g.id, status: g.status, scores: g.scores, winner: g.winner, manual: false }));
    if (updates.length) await updateGames(updates);
    await updateSync({ last_success: now, last_error: null });
    return { updated: updates.length };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await updateSync({ last_error: msg }).catch(() => {});
    return { error: msg };
  }
}

export async function getSyncState() {
  const { data } = await db().from("sync_state").select("*").eq("id", 1).single();
  return data as { last_attempt: string | null; last_success: string | null; last_error: string | null } | null;
}
