import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseNcaaBracket } from "../lib/ncaa.ts";
import { scoreBracket, MAX_POINTS, type GameResult } from "../lib/scoring.ts";
import { predictedTeams, validatePicks, type Picks } from "../lib/tournament.ts";
import { checkBracketName } from "../lib/nameFilter.ts";

const html = readFileSync(new URL("./fixtures/ncaa-bracket.html", import.meta.url), "utf8");

test("parses ncaa.com bracket pods", () => {
  const r = parseNcaaBracket(html);
  const byId = Object.fromEntries(r.map((g) => [g.id, g]));
  assert.deepEqual(byId[1], { id: 1, status: "final", scores: { UCLA: 16, CUI: 6 }, winner: "UCLA" });
  assert.equal(byId[2].winner, "Fordham");
  assert.equal(byId[3].winner, "Long Beach St.");
  assert.equal(byId[4].status, "live");
  assert.equal(byId[4].winner, null);
  assert.deepEqual(byId[5].scores, { Fordham: 10, UCLA: 9 });
  assert.equal(byId[6].status, "pre");
});

const picks: Picks = {
  "1": { a: 16, b: 6 },   // UCLA 16-6: exact
  "2": { a: 9, b: 11 },   // Princeton 9 Fordham 11: right winner, diff right, Fordham goals wrong
  "3": { a: 12, b: 10 },  // Stanford wins (wrong); Stanford goals right
  "4": { a: 7, b: 10 },
  "5": { a: 9, b: 10 },   // UCLA 9 Fordham 10 -> Fordham wins, exact by slot
  "6": { a: 10, b: 8 },
  "7": { a: 11, b: 9 },
};

test("predicted teams follow picks", () => {
  const p = predictedTeams(picks);
  assert.deepEqual(p.teams[5], ["UCLA", "Fordham"]);
  assert.deepEqual(p.teams[6], ["Stanford", "California"]);
  assert.equal(p.winners[5], "Fordham");
  assert.equal(p.winners[7], "Fordham");
});

test("scores a bracket against results", () => {
  const results: Record<number, GameResult> = Object.fromEntries(parseNcaaBracket(html).map((g) => [g.id, g]));
  const s = scoreBracket(picks, results);
  const g = Object.fromEntries(s.games.map((x) => [x.gameId, x]));
  assert.equal(g[1].total, 2 + 5);           // winner + exact (1+1+1+2)
  assert.equal(g[2].total, 2 + 0 + 0 + 1);   // winner, Princeton 9 != 11, Fordham 11 != 13, diff 2 == 2
  assert.equal(g[3].total, 0 + 1 + 0 + 0);   // wrong winner, Stanford 12 right, diff 2 != 1
  assert.equal(g[5].total, 4 + 5);           // semis: winner + exact
  assert.equal(s.total, 7 + 3 + 1 + 9);
  assert.equal(s.exacts, 2);
  assert.equal(s.correctWinners, 3); // games 1, 2, 5
  assert.equal(s.correctDiffs, 3);   // games 1, 2, 5
  assert.equal(MAX_POINTS, 24 + 35);
  // Game 6 pick (Stanford) is eliminated; Fordham (picked champion) is still alive.
  // Remaining: game 4 (2+5), game 6 (0+5), game 7 (8+5)
  assert.equal(s.possible, s.total + 7 + 5 + 13);
});

test("margin point needs the right winner", () => {
  const results: Record<number, GameResult> = {
    3: { id: 3, status: "final", scores: { Stanford: 11, "Long Beach St.": 8 }, winner: "Stanford" },
  };
  const flipped = { ...picks, "3": { a: 9, b: 12 } }; // Long Beach St. by 3, but Stanford won by 3
  const g = scoreBracket(flipped, results).games.find((x) => x.gameId === 3)!;
  assert.equal(g.diffPt, 0);
  assert.equal(g.total, 0);
  const right = scoreBracket({ ...picks, "3": { a: 13, b: 10 } }, results).games.find((x) => x.gameId === 3)!;
  assert.equal(right.diffPt, 1);
  assert.equal(right.total, 2 + 1);
});

test("validates picks", () => {
  assert.ok(validatePicks(picks).picks);
  assert.match(validatePicks({ ...picks, "3": { a: 5, b: 5 } }).error!, /tie/);
  assert.match(validatePicks({ ...picks, "7": { a: "", b: 3 } }).error!, /Enter a score/);
  assert.match(validatePicks({ ...picks, "2": { a: -1, b: 3 } }).error!, /whole numbers/);
});

test("filters bracket names", () => {
  assert.equal(checkBracketName("  Splash   Bros ").name, "Splash Bros");
  assert.ok(checkBracketName("Bruins #1 Fan").name);
  assert.ok(checkBracketName("Scunthorpe Shooters").name);
  assert.ok(checkBracketName("f u c k").error);
  assert.ok(checkBracketName("sh1thead").error);
  assert.ok(checkBracketName("ab").error);
  assert.ok(checkBracketName("<script>").error);
});

test("keeps pulling scores after the window until the championship is final", async () => {
  const { shouldSync, SYNC_START, SYNC_END } = await import("../lib/tournament.ts");
  const hour = 3_600_000, day = 24 * hour;
  const after = SYNC_END.getTime() + 2 * day; // e.g. Dec 8
  assert.equal(shouldSync(SYNC_START.getTime() - hour, 0, false), false, "not before the first game");
  assert.equal(shouldSync(SYNC_START.getTime() + hour, 0, false), true, "during the window");
  assert.equal(shouldSync(SYNC_START.getTime() + hour, SYNC_START.getTime() + 50 * 60_000, false), false, "at most every 30 min");
  assert.equal(shouldSync(after, 0, false), true, "final still missing after the window");
  assert.equal(shouldSync(after, 0, true), false, "stops once every game is final");
  assert.equal(shouldSync(SYNC_END.getTime() + 8 * day, 0, false), false, "gives up after a week");
});

test("parses a final championship pod", () => {
  const champHtml = html.replace(
    /<div id="301"[\s\S]*?<\/a><\/div>/,
    '<div id="301" class="play-pod game-pod pod-0 final"><a><div class="pod-status"><span class="state">FINAL</span></div><div class="teams">' +
      '<div class="team winner"><span class="name">Fordham</span><span class="score">11</span></div>' +
      '<div class="team"><span class="name">Long Beach St.</span><span class="score">9</span></div></div></a></div>',
  );
  const g7 = parseNcaaBracket(champHtml).find((g) => g.id === 7)!;
  assert.deepEqual(g7, { id: 7, status: "final", scores: { Fordham: 11, "Long Beach St.": 9 }, winner: "Fordham" });
});
