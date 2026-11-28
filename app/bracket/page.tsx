import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/supabase";
import { getBracketByUser, getResults } from "@/lib/data";
import { isLocked, LOCK_AT } from "@/lib/tournament";
import { pickCells } from "@/lib/cells";
import BracketEditor from "@/components/BracketEditor";
import { BracketGrid } from "@/components/BracketGrid";
import Countdown from "@/components/Countdown";

export const dynamic = "force-dynamic";

export default async function MyBracket() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const bracket = await getBracketByUser(user.id);

  if (isLocked()) {
    if (!bracket)
      return (
        <section className="narrow">
          <h1>Brackets are locked</h1>
          <p>The first game has started, so new brackets can&apos;t be made. Follow along on the <Link href="/live">live bracket</Link>.</p>
        </section>
      );
    const { cells, champion, score } = pickCells(bracket.picks, await getResults());
    return (
      <section>
        <h1>{bracket.name}</h1>
        <p className="muted">Locked. {score.total} points so far, {score.possible} still possible.</p>
        <BracketGrid cells={cells} champion={champion} />
      </section>
    );
  }

  return (
    <section>
      <h1>{bracket ? "Edit your bracket" : "Create your bracket"}</h1>
      <p className="muted">
        Signed in as {user.email}. <Countdown to={LOCK_AT.toISOString()} />.
      </p>
      <BracketEditor initialName={bracket?.name ?? ""} initialPicks={bracket?.picks ?? null} isNew={!bracket} />
    </section>
  );
}
