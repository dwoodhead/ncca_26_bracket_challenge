import { GAMES, WINNER_POINTS, predictedTeams, slotTeams, type Picks } from "./tournament.ts";

export type GameResult = {
  id: number;
  status: "pre" | "live" | "final";
  // Goals by team name, as reported by the score source.
  scores: Record<string, number>;
  winner: string | null;
};

export type GameScore = {
  gameId: number;
  winnerPts: number;
  goalsAPt: number;
  goalsBPt: number;
  diffPt: number;
  exactPt: number;
  total: number;
};

/** Actual teams in each slot, following real winners. */
export function actualSlots(results: Record<number, GameResult>) {
  return slotTeams((id) => (results[id]?.status === "final" ? results[id].winner : null));
}

/**
 * Score one bracket against final results.
 * - Winner: 2 / 4 / 8 points by round if the bracket's predicted winner won.
 * - Score guess, compared slot by slot (top team vs top team, bottom vs bottom):
 *   1 for the top team's goals, 1 for the bottom team's goals,
 *   1 for the winning margin (only if the predicted winner won), 2 bonus for the exact score.
 */
export function scoreBracket(picks: Picks, results: Record<number, GameResult>) {
  const predicted = predictedTeams(picks);
  const slots = actualSlots(results);
  const games: GameScore[] = [];
  let total = 0;
  let exacts = 0;
  let correctWinners = 0;
  let correctDiffs = 0;
  for (const g of GAMES) {
    const r = results[g.id];
    const p = picks[String(g.id)];
    if (!r || r.status !== "final" || !p) continue;
    const [ta, tb] = slots[g.id];
    if (!ta || !tb || r.scores[ta] == null || r.scores[tb] == null) continue;
    const aa = r.scores[ta];
    const ab = r.scores[tb];
    const pickedWinner = !!predicted.winners[g.id] && predicted.winners[g.id] === r.winner;
    const winnerPts = pickedWinner ? WINNER_POINTS[g.round] : 0;
    const goalsAPt = p.a === aa ? 1 : 0;
    const goalsBPt = p.b === ab ? 1 : 0;
    // The margin only counts when the predicted winner actually won by that many goals.
    const diffPt = pickedWinner && Math.abs(p.a - p.b) === Math.abs(aa - ab) ? 1 : 0;
    const exactPt = p.a === aa && p.b === ab ? 2 : 0;
    const t = winnerPts + goalsAPt + goalsBPt + diffPt + exactPt;
    if (exactPt) exacts++;
    if (winnerPts) correctWinners++;
    if (diffPt) correctDiffs++;
    total += t;
    games.push({ gameId: g.id, winnerPts, goalsAPt, goalsBPt, diffPt, exactPt, total: t });
  }
  // Most points a bracket can still reach: current total plus everything possible in unplayed games.
  let possible = total;
  for (const g of GAMES) {
    if (results[g.id]?.status === "final") continue;
    const w = predicted.winners[g.id];
    const eliminated = w && isEliminated(w, results);
    possible += (eliminated ? 0 : WINNER_POINTS[g.round]) + 5;
  }
  return { total, exacts, correctWinners, correctDiffs, games, possible };
}

function isEliminated(team: string, results: Record<number, GameResult>) {
  return Object.values(results).some(
    (r) => r.status === "final" && r.winner && r.winner !== team && r.scores[team] != null,
  );
}

export const MAX_POINTS = GAMES.reduce((s, g) => s + WINNER_POINTS[g.round] + 5, 0);
