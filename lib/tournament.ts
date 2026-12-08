// Tournament data, read from the official 2026 bracket (all times Eastern).
export const SITE_NAME = "NCAA Bracket Challenge 2026";

// Picks lock at the first game's tip-off: Dec 4, 2026, 3:00 p.m. ET.
// Override with NEXT_PUBLIC_LOCK_AT (ISO time) for testing.
export const LOCK_AT = new Date(
  process.env.NEXT_PUBLIC_LOCK_AT || "2026-12-04T20:00:00Z",
);

// Pull scores from NCAA.com only between the first game and Dec 6, 9 p.m. ET.
export const SYNC_START = LOCK_AT;
export const SYNC_END = new Date(process.env.SYNC_END || "2026-12-07T02:00:00Z");
export const SYNC_EVERY_MINUTES = 30;
// If a game (usually the championship) is still not final when the window closes,
// keep pulling for up to this long so the last result isn't missed.
export const SYNC_GRACE_DAYS = 7;

/**
 * Whether it's time to pull scores. Inside the window: every SYNC_EVERY_MINUTES.
 * After it: only while some game isn't final yet, for at most SYNC_GRACE_DAYS.
 */
export function shouldSync(
  now: number,
  lastAttempt: number,
  allFinal: boolean,
): boolean {
  if (now < SYNC_START.getTime()) return false;
  if (now > SYNC_END.getTime() && (allFinal || now > SYNC_END.getTime() + SYNC_GRACE_DAYS * 86_400_000))
    return false;
  return now - lastAttempt >= SYNC_EVERY_MINUTES * 60_000;
}

export function isLocked(now: Date = new Date()): boolean {
  return now.getTime() >= LOCK_AT.getTime();
}

export type Team = { name: string; seed?: number; record: string };

export const TEAMS: Record<string, Team> = {
  UCLA: { name: "UCLA", seed: 1, record: "22-3" },
  CUI: { name: "CUI", record: "22-11" },
  Princeton: { name: "Princeton", record: "27-4" },
  Fordham: { name: "Fordham", seed: 4, record: "25-3" },
  Stanford: { name: "Stanford", seed: 2, record: "21-3" },
  "Long Beach St.": { name: "Long Beach St.", record: "20-9" },
  "LMU (CA)": { name: "LMU (CA)", record: "20-8" },
  California: { name: "California", seed: 3, record: "17-6" },
};

export type GameDef = {
  id: number;
  round: 1 | 2 | 3;
  label: string;
  startsAt: string; // ISO
  timeLabel: string;
  // Round 1 games have fixed teams; later games take the winners of feeder games.
  teams?: [string, string];
  feeders?: [number, number];
  ncaaPodId: string; // id of the game on ncaa.com's official bracket page
};

export const GAMES: GameDef[] = [
  { id: 1, round: 1, label: "Game 1", startsAt: "2026-12-04T20:00:00Z", timeLabel: "Fri Dec 4, 3 p.m. ET", teams: ["UCLA", "CUI"], ncaaPodId: "101" },
  { id: 2, round: 1, label: "Game 2", startsAt: "2026-12-04T22:00:00Z", timeLabel: "Fri Dec 4, 5 p.m. ET", teams: ["Princeton", "Fordham"], ncaaPodId: "102" },
  { id: 3, round: 1, label: "Game 3", startsAt: "2026-12-05T00:00:00Z", timeLabel: "Fri Dec 4, 7 p.m. ET", teams: ["Stanford", "Long Beach St."], ncaaPodId: "103" },
  { id: 4, round: 1, label: "Game 4", startsAt: "2026-12-05T02:00:00Z", timeLabel: "Fri Dec 4, 9 p.m. ET", teams: ["LMU (CA)", "California"], ncaaPodId: "104" },
  { id: 5, round: 2, label: "Game 5 (Semifinal)", startsAt: "2026-12-05T22:00:00Z", timeLabel: "Sat Dec 5, 5 p.m. ET", feeders: [1, 2], ncaaPodId: "201" },
  { id: 6, round: 2, label: "Game 6 (Semifinal)", startsAt: "2026-12-06T00:00:00Z", timeLabel: "Sat Dec 5, 7 p.m. ET", feeders: [3, 4], ncaaPodId: "202" },
  { id: 7, round: 3, label: "Game 7 (Championship)", startsAt: "2026-12-06T23:00:00Z", timeLabel: "Sun Dec 6, 6 p.m. ET", feeders: [5, 6], ncaaPodId: "301" },
];

export const ROUND_NAMES: Record<number, string> = {
  1: "First Round",
  2: "Semifinals",
  3: "Championship",
};

export const WINNER_POINTS: Record<number, number> = { 1: 2, 2: 4, 3: 8 };

export const NCAA_BRACKET_URL =
  process.env.SCORES_URL || "https://www.ncaa.com/brackets/waterpolo-men/nc/2026";

// A guess for one game: goals for the top team (a) and the bottom team (b).
export type ScoreGuess = { a: number; b: number };
export type Picks = Record<string, ScoreGuess>; // keyed by game id "1".."7"

/** Teams in each game's top/bottom slot, given winners of earlier games. */
export function slotTeams(
  winnerOf: (gameId: number) => string | null,
): Record<number, [string | null, string | null]> {
  const out: Record<number, [string | null, string | null]> = {};
  for (const g of GAMES) {
    out[g.id] = g.teams
      ? [g.teams[0], g.teams[1]]
      : [winnerOf(g.feeders![0]), winnerOf(g.feeders![1])];
  }
  return out;
}

/** The teams a bracket expects in each game, following its own predicted winners. */
export function predictedTeams(picks: Picks) {
  const winners: Record<number, string | null> = {};
  const teams: Record<number, [string | null, string | null]> = {};
  for (const g of GAMES) {
    const [ta, tb] = g.teams
      ? g.teams
      : [winners[g.feeders![0]] ?? null, winners[g.feeders![1]] ?? null];
    teams[g.id] = [ta, tb];
    const p = picks[String(g.id)];
    winners[g.id] =
      p && Number.isInteger(p.a) && Number.isInteger(p.b) && p.a !== p.b
        ? p.a > p.b ? ta : tb
        : null;
  }
  return { teams, winners };
}

export function validatePicks(raw: unknown): { picks?: Picks; error?: string } {
  if (!raw || typeof raw !== "object") return { error: "Missing picks." };
  const picks: Picks = {};
  for (const g of GAMES) {
    const p = (raw as Record<string, unknown>)[String(g.id)] as
      | { a?: unknown; b?: unknown }
      | undefined;
    const a = Number(p?.a);
    const b = Number(p?.b);
    if (!p || p.a === "" || p.b === "" || p.a == null || p.b == null)
      return { error: `Enter a score for both teams in ${g.label}.` };
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || a > 50 || b > 50)
      return { error: `Scores in ${g.label} must be whole numbers from 0 to 50.` };
    if (a === b)
      return { error: `${g.label} can't be a tie. Pick a winner by giving them more goals.` };
    picks[String(g.id)] = { a, b };
  }
  return { picks };
}
