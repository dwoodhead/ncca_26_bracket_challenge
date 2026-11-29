import { GAMES, LOCK_AT } from "@/lib/tournament";
import { MAX_POINTS } from "@/lib/scoring";

export default function Rules() {
  const lock = LOCK_AT.toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "full", timeStyle: "short" });
  return (
    <section className="prose">
      <h1>Rules &amp; Scoring</h1>
      <h2>Making your bracket</h2>
      <ul>
        <li>Sign in with your email. One bracket per email address.</li>
        <li>Give your bracket a name.</li>
        <li>Predict the final score of all {GAMES.length} games. The team you give more goals to advances to the next round. Ties aren&apos;t allowed.</li>
        <li>You can edit your bracket as many times as you like until the first game starts: <strong>{lock} ET</strong>. After that, all brackets are locked and everyone&apos;s picks become visible.</li>
      </ul>

      <h2>Picking winners</h2>
      <table className="table">
        <thead><tr><th>Round</th><th>Games</th><th>Points per correct winner</th></tr></thead>
        <tbody>
          <tr><td>First round (Dec. 4)</td><td>4</td><td>2</td></tr>
          <tr><td>Semifinals (Dec. 5)</td><td>2</td><td>4</td></tr>
          <tr><td>Championship (Dec. 6)</td><td>1</td><td>8</td></tr>
        </tbody>
      </table>

      <h2>Guessing the score (every game)</h2>
      <table className="table">
        <thead><tr><th>You guessed…</th><th>Points</th></tr></thead>
        <tbody>
          <tr><td>The right number of goals for the first team</td><td>1</td></tr>
          <tr><td>The right number of goals for the second team</td><td>1</td></tr>
          <tr><td>The right winning margin (only counts if you also picked the winner)</td><td>1</td></tr>
          <tr><td>Bonus for the exact score</td><td>2</td></tr>
          <tr><td><strong>Exact score total</strong></td><td><strong>5</strong></td></tr>
        </tbody>
      </table>
      <p className="muted">
        Example: you guess UCLA 12, CUI 8 and it ends UCLA 12, CUI 7. You get 2 for the winner and 1 for UCLA&apos;s goals, so 3 points.
        If it ends UCLA 11, CUI 7 you get 2 for the winner and 1 for the 4-goal margin. If CUI wins 12-8, you get nothing, even though the margin is also 4.
      </p>
      <p className="muted">
        In the semifinals and final, score guesses are compared by bracket position (the top team against the top team, the bottom team against the bottom team), even if the teams you picked to get there were knocked out.
        Shootout games count the score shown as final on NCAA.com.
      </p>

      <h2>Leaderboard</h2>
      <ul>
        <li>The most points possible is {MAX_POINTS}.</li>
        <li>Ties on points are broken by, in order: the most games with the winner picked correctly, then the most games with the winning margin picked correctly, then the most exact scores.</li>
        <li>Scores update automatically from NCAA.com every 30 minutes during the tournament (Dec. 4, 3 p.m. ET to Dec. 6, 9 p.m. ET).</li>
      </ul>
    </section>
  );
}
