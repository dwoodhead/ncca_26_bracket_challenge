import { redirect } from "next/navigation";
import { currentUser, isAdmin } from "@/lib/supabase";
import { getResults, getSyncState, listBrackets } from "@/lib/data";
import { actualSlots } from "@/lib/scoring";
import { GAMES, TEAMS } from "@/lib/tournament";
import { adminSaveGame, adminSyncNow } from "../actions";

export const dynamic = "force-dynamic";

export default async function Admin() {
  const user = await currentUser();
  if (!isAdmin(user?.email)) redirect("/");
  const [results, sync, brackets] = await Promise.all([getResults(), getSyncState(), listBrackets()]);
  const count = brackets.length;
  const slots = actualSlots(results);
  const teamNames = Object.keys(TEAMS);
  return (
    <section>
      <h1>Admin</h1>
      <p>{count ?? 0} brackets entered.</p>
      <div className="card">
        <p className="small">
          Last sync attempt: {sync?.last_attempt ?? "never"} · last success: {sync?.last_success ?? "never"}
          {sync?.last_error ? <span className="error"> · last error: {sync.last_error}</span> : null}
        </p>
        <form action={adminSyncNow}><button>Pull scores from NCAA.com now</button></form>
      </div>
      <h2>Games</h2>
      <p className="muted small">If NCAA.com is wrong or down, enter a score here and tick &quot;Manual&quot; so the auto sync won&apos;t overwrite it. Untick to go back to automatic.</p>
      {GAMES.map((g) => {
        const r = results[g.id];
        const [ta, tb] = slots[g.id];
        const teams = Object.keys(r?.scores ?? {});
        const a = ta ?? teams[0] ?? "";
        const b = tb ?? teams.find((t) => t !== a) ?? "";
        return (
          <form action={adminSaveGame} key={g.id} className="card admin-game">
            <input type="hidden" name="id" value={g.id} />
            <strong>{g.label}</strong>
            <select name="teamA" defaultValue={a}><option value="">Team</option>{teamNames.map((t) => <option key={t}>{t}</option>)}</select>
            <input name="scoreA" className="goals" defaultValue={r?.scores?.[a] ?? ""} />
            <select name="teamB" defaultValue={b}><option value="">Team</option>{teamNames.map((t) => <option key={t}>{t}</option>)}</select>
            <input name="scoreB" className="goals" defaultValue={r?.scores?.[b] ?? ""} />
            <select name="status" defaultValue={r?.status ?? "pre"}>
              <option value="pre">Not started</option><option value="live">Live</option><option value="final">Final</option>
            </select>
            <select name="winner" defaultValue={r?.winner ?? ""}>
              <option value="">Winner: higher score</option>{teamNames.map((t) => <option key={t}>{t}</option>)}
            </select>
            <label className="small"><input type="checkbox" name="manual" defaultChecked={r?.manual} /> Manual</label>
            <button>Save</button>
          </form>
        );
      })}
    </section>
  );
}
