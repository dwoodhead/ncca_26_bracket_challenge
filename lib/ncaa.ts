import { parse } from "node-html-parser";
import { GAMES, TEAMS } from "./tournament.ts";
import type { GameResult } from "./scoring.ts";

// Map names as ncaa.com prints them to our team names.
const ALIASES: Record<string, string> = {
  "concordia irvine": "CUI",
  "long beach state": "Long Beach St.",
  "loyola marymount": "LMU (CA)",
  lmu: "LMU (CA)",
  cal: "California",
};

export function canonicalTeam(raw: string): string | null {
  const name = raw.replace(/\s+/g, " ").trim();
  if (TEAMS[name]) return name;
  const lower = name.toLowerCase();
  for (const t of Object.keys(TEAMS)) if (t.toLowerCase() === lower) return t;
  return ALIASES[lower] ?? null;
}

/** Parse the ncaa.com official bracket page into results for games 1-7. */
export function parseNcaaBracket(html: string): GameResult[] {
  const root = parse(html);
  const out: GameResult[] = [];
  for (const g of GAMES) {
    const pod = root.querySelector(`[id="${g.ncaaPodId}"].game-pod`) ?? root.querySelector(`[id="${g.ncaaPodId}"]`);
    if (!pod) continue;
    const cls = pod.getAttribute("class") || "";
    const stateText = pod.querySelector(".state")?.text.trim().toUpperCase() || "";
    const status: GameResult["status"] = /\bfinal\b/.test(cls) || stateText.startsWith("FINAL")
      ? "final"
      : /\blive\b/.test(cls) || (stateText && stateText !== "" && !/\bpre\b/.test(cls))
        ? "live"
        : "pre";
    const scores: Record<string, number> = {};
    let winner: string | null = null;
    for (const t of pod.querySelectorAll(".team")) {
      const name = canonicalTeam(t.querySelector(".name")?.text || "");
      if (!name) continue;
      const m = (t.querySelector(".score")?.text || "").match(/\d+/);
      if (m) scores[name] = parseInt(m[0], 10);
      if (/\bwinner\b/.test(t.getAttribute("class") || "")) winner = name;
    }
    const names = Object.keys(scores);
    if (status === "final" && !winner && names.length === 2 && scores[names[0]] !== scores[names[1]]) {
      winner = scores[names[0]] > scores[names[1]] ? names[0] : names[1];
    }
    out.push({ id: g.id, status: names.length === 2 ? status : "pre", scores, winner: status === "final" ? winner : null });
  }
  return out;
}
