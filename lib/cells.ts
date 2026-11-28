import type { Cell, Line } from "@/components/BracketGrid";
import { GAMES, predictedTeams, type Picks } from "./tournament.ts";
import { actualSlots, scoreBracket, type GameResult } from "./scoring.ts";

/** Cells for the real tournament: actual teams, scores and winners. */
export function liveCells(results: Record<number, GameResult>) {
  const slots = actualSlots(results);
  const cells: Record<number, Cell> = {};
  for (const g of GAMES) {
    const r = results[g.id];
    const [ta, tb] = slots[g.id];
    const line = (t: string | null): Line => ({
      team: t,
      score: t && r && r.status !== "pre" ? r.scores[t] ?? "" : "",
      state: r?.status === "final" && t ? (r.winner === t ? "win" : "loss") : "",
    });
    cells[g.id] = {
      lines: [line(ta), line(tb)],
      status: r?.status === "final" ? "Final" : r?.status === "live" ? "● Live" : undefined,
    };
  }
  const champ = results[7]?.status === "final" ? results[7].winner : null;
  return { cells, champion: { team: champ, state: champ ? "win" : "" } as Line };
}

/** Cells for one person's bracket, marked against results so far. */
export function pickCells(picks: Picks, results: Record<number, GameResult>) {
  const { teams, winners } = predictedTeams(picks);
  const score = scoreBracket(picks, results);
  const byGame = Object.fromEntries(score.games.map((s) => [s.gameId, s]));
  const slots = actualSlots(results);
  const cells: Record<number, Cell> = {};
  for (const g of GAMES) {
    const p = picks[String(g.id)];
    const r = results[g.id];
    const final = r?.status === "final";
    const [ta, tb] = teams[g.id];
    const [aa, ab] = slots[g.id];
    const line = (t: string | null, goals: number | undefined, actualTeam: string | null): Line => {
      const picked = winners[g.id] === t;
      let state: Line["state"] = "";
      if (picked) state = final ? (r!.winner === t ? "correct" : "wrong") : "pending";
      const note = final && actualTeam && actualTeam !== t ? `actual: ${actualTeam}` : undefined;
      return { team: t, score: goals, state, note };
    };
    const s = byGame[g.id];
    const actual = final && aa && ab ? `Actual ${r!.scores[aa]}–${r!.scores[ab]}` : "";
    cells[g.id] = {
      lines: [line(ta, p?.a, aa), line(tb, p?.b, ab)],
      footer: final && s ? `${actual} · +${s.total} pts` : r?.status === "live" ? "In progress" : undefined,
    };
  }
  const champ = winners[7];
  const champFinal = results[7]?.status === "final";
  return {
    cells,
    champion: {
      team: champ,
      state: champFinal ? (results[7].winner === champ ? "correct" : "wrong") : "pending",
    } as Line,
    score,
  };
}
