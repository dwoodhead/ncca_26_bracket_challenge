import { GAMES, ROUND_NAMES, TEAMS } from "@/lib/tournament";

export type Line = {
  team: string | null;
  score?: string | number | null;
  state?: "win" | "loss" | "correct" | "wrong" | "pending" | "";
  note?: string;
};
export type Cell = { lines: [Line, Line]; footer?: React.ReactNode; status?: string };

function TeamLabel({ team }: { team: string | null }) {
  if (!team) return <span className="tbd">TBD</span>;
  const t = TEAMS[team];
  return (
    <span className="team-name">
      {t?.seed ? <span className="seed">#{t.seed}</span> : null}
      {team}
    </span>
  );
}

/** A read-only bracket: three rounds plus the champion. */
export function BracketGrid({
  cells,
  champion,
  renderLine,
}: {
  cells: Record<number, Cell>;
  champion?: Line;
  renderLine?: (gameId: number, idx: 0 | 1, line: Line) => React.ReactNode;
}) {
  const rounds = [1, 2, 3] as const;
  return (
    <div className="bracket">
      {rounds.map((r) => (
        <div className={`round round-${r}`} key={r}>
          <h3>{ROUND_NAMES[r]}</h3>
          <div className="games">
            {GAMES.filter((g) => g.round === r).map((g) => {
              const c = cells[g.id];
              return (
                <div className="game" key={g.id}>
                  <div className="game-head">
                    <span>{g.label.replace(/ \(.*\)/, "")}</span>
                    <span className="muted">{c?.status || g.timeLabel}</span>
                  </div>
                  {c?.lines.map((l, i) =>
                    renderLine ? (
                      <div key={i}>{renderLine(g.id, i as 0 | 1, l)}</div>
                    ) : (
                      <div className={`line ${l.state || ""}`} key={i}>
                        <TeamLabel team={l.team} />
                        {l.note ? <span className="note">{l.note}</span> : null}
                        <span className="score">{l.score ?? ""}</span>
                      </div>
                    ),
                  )}
                  {c?.footer ? <div className="game-foot">{c.footer}</div> : null}
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <div className="round round-champ">
        <h3>National Champion</h3>
        <div className="games">
          <div className="game champ">
            <div className={`line ${champion?.state || ""}`}>
              <TeamLabel team={champion?.team ?? null} />
              {champion?.note ? <span className="note">{champion.note}</span> : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export { TeamLabel };
