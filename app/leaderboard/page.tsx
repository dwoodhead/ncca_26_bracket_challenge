import Link from "next/link";
import { getLeaderboard, syncScoresIfStale } from "@/lib/data";
import { isLocked } from "@/lib/tournament";
import { MAX_POINTS } from "@/lib/scoring";
import AutoRefresh from "@/components/AutoRefresh";

export const dynamic = "force-dynamic";

export default async function Leaderboard() {
  await syncScoresIfStale();
  const rows = await getLeaderboard();
  const locked = isLocked();
  return (
    <section>
      <AutoRefresh seconds={60} />
      <h1>Leaderboard</h1>
      <p className="muted">
        {rows.length} bracket{rows.length === 1 ? "" : "s"} entered. {locked ? "Click a bracket to see its picks." : "Picks are hidden until brackets lock at the first game."}
      </p>
      <table className="table leaderboard">
        <thead>
          <tr><th>#</th><th>Bracket</th><th className="num">Points</th><th className="num">Winners right</th><th className="num">Differences right</th><th className="num">Exact scores</th><th className="num">Max possible</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>{r.rank}</td>
              <td>{locked ? <Link href={`/brackets/${r.id}`}>{r.name}</Link> : r.name}</td>
              <td className="num"><strong>{r.total}</strong></td>
              <td className="num">{r.correctWinners}</td>
              <td className="num">{r.correctDiffs}</td>
              <td className="num">{r.exacts}</td>
              <td className="num">{r.possible} / {MAX_POINTS}</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr><td colSpan={7} className="muted">The pool is empty. <Link href="/bracket">Be the first one in.</Link></td></tr>
          )}
        </tbody>
      </table>
    </section>
  );
}
