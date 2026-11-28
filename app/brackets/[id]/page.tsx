import { notFound } from "next/navigation";
import Link from "next/link";
import { getBracketById, getResults } from "@/lib/data";
import { currentUser } from "@/lib/supabase";
import { isLocked } from "@/lib/tournament";
import { pickCells } from "@/lib/cells";
import { BracketGrid } from "@/components/BracketGrid";

export const dynamic = "force-dynamic";

export default async function ViewBracket({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const bracket = await getBracketById(id);
  if (!bracket) notFound();
  const user = await currentUser();
  if (!isLocked() && user?.id !== bracket.user_id)
    return (
      <section className="narrow">
        <h1>{bracket.name}</h1>
        <p>Picks stay hidden until brackets lock at the first game. <Link href="/leaderboard">Back to the leaderboard</Link></p>
      </section>
    );
  const { cells, champion, score } = pickCells(bracket.picks, await getResults());
  return (
    <section>
      <h1>{bracket.name}</h1>
      <p className="muted">{score.total} points · {score.exacts} exact score{score.exacts === 1 ? "" : "s"} · {score.possible} still possible</p>
      <BracketGrid cells={cells} champion={champion} />
      <p className="legend muted small"><span className="line correct">correct pick</span> <span className="line wrong">wrong pick</span> <span className="line pending">pick pending</span></p>
    </section>
  );
}
