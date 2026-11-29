"use client";
import { useActionState, useMemo, useState } from "react";
import { GAMES, ROUND_NAMES, TEAMS, predictedTeams, type Picks } from "@/lib/tournament";
import { saveBracket } from "@/app/actions";

type Draft = Record<string, { a: string; b: string }>;

function toDraft(p?: Picks | null): Draft {
  const d: Draft = {};
  for (const g of GAMES) {
    const x = p?.[String(g.id)];
    d[g.id] = { a: x ? String(x.a) : "", b: x ? String(x.b) : "" };
  }
  return d;
}

function TeamName({ team }: { team: string | null }) {
  if (!team) return <span className="tbd">Pick earlier game</span>;
  const t = TEAMS[team];
  return (
    <span className="team-name">
      {t?.seed ? <span className="seed">#{t.seed}</span> : null}
      {team}
    </span>
  );
}

export default function BracketEditor({
  initialName,
  initialPicks,
  isNew,
}: {
  initialName: string;
  initialPicks: Picks | null;
  isNew: boolean;
}) {
  const [name, setName] = useState(initialName);
  const [draft, setDraft] = useState<Draft>(() => toDraft(initialPicks));
  const [state, action, pending] = useActionState(saveBracket, { ok: false, message: "" });

  const numeric: Picks = useMemo(() => {
    const p: Picks = {};
    for (const [k, v] of Object.entries(draft))
      if (v.a !== "" && v.b !== "") p[k] = { a: Number(v.a), b: Number(v.b) };
    return p;
  }, [draft]);
  const { teams, winners } = predictedTeams(numeric);
  const champion = winners[7];

  const set = (id: number, side: "a" | "b", val: string) =>
    setDraft((d) => ({ ...d, [id]: { ...d[id], [side]: val.replace(/[^0-9]/g, "").slice(0, 2) } }));

  return (
    <form action={action} className="editor">
      <label className="field">
        <span>Bracket name</span>
        <input name="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required placeholder="e.g. Skip Shot Society" />
      </label>
      <p className="muted small">
        Punch in your predicted score for every game. More goals moves on. No ties in this pool, so somebody has to win.
      </p>
      <input type="hidden" name="picks" value={JSON.stringify(draft)} />
      <div className="bracket">
        {([1, 2, 3] as const).map((r) => (
          <div className={`round round-${r}`} key={r}>
            <h3>{ROUND_NAMES[r]}</h3>
            <div className="games">
              {GAMES.filter((g) => g.round === r).map((g) => {
                const [ta, tb] = teams[g.id];
                const d = draft[g.id];
                const tie = d.a !== "" && d.a === d.b;
                return (
                  <div className={`game ${tie ? "has-error" : ""}`} key={g.id}>
                    <div className="game-head">
                      <span>{g.label.replace(/ \(.*\)/, "")}</span>
                      <span className="muted">{g.timeLabel}</span>
                    </div>
                    {([["a", ta], ["b", tb]] as const).map(([side, team]) => (
                      <div className={`line ${winners[g.id] && winners[g.id] === team ? "win" : ""}`} key={side}>
                        <TeamName team={team} />
                        <input
                          className="goals"
                          inputMode="numeric"
                          aria-label={`${team ?? "Team"} goals in ${g.label}`}
                          value={d[side]}
                          onChange={(e) => set(g.id, side, e.target.value)}
                          placeholder="–"
                        />
                      </div>
                    ))}
                    {tie ? <div className="game-foot error">No ties. Someone has to win.</div> : null}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        <div className="round round-champ">
          <h3>Your Champion</h3>
          <div className="games">
            <div className="game champ">
              <div className="line win">{champion ? <TeamName team={champion} /> : <span className="tbd">TBD</span>}</div>
            </div>
          </div>
        </div>
      </div>
      <div className="actions">
        <button type="submit" disabled={pending}>
          {pending ? "Saving…" : isNew ? "Lock it in" : "Save changes"}
        </button>
        {state.message ? <span className={state.ok ? "ok" : "error"}>{state.message}</span> : null}
      </div>
    </form>
  );
}
