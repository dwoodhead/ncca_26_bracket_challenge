import { getResults, getSyncState, syncScoresIfStale } from "@/lib/data";
import { liveCells } from "@/lib/cells";
import { BracketGrid } from "@/components/BracketGrid";
import AutoRefresh from "@/components/AutoRefresh";

export const dynamic = "force-dynamic";

export default async function Live() {
  await syncScoresIfStale();
  const [results, sync] = await Promise.all([getResults(), getSyncState()]);
  const { cells, champion } = liveCells(results);
  const updated = sync?.last_success
    ? new Date(sync.last_success).toLocaleTimeString("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" }) + " ET"
    : "not yet";
  return (
    <section>
      <AutoRefresh seconds={60} />
      <h1>Live from the Pool</h1>
      <p className="muted">Scores from NCAA.com, updated every 30 minutes from the first game until Dec. 6 at 9 p.m. ET. Last updated {updated}.</p>
      <BracketGrid cells={cells} champion={champion} />
    </section>
  );
}
