import { readFileSync } from "node:fs";
import { resolveMatches } from "../src/lib/tournament.ts";
import type { TournamentData } from "../src/types.ts";

const data = JSON.parse(
  readFileSync(new URL("../data/matches.json", import.meta.url), "utf8"),
) as TournamentData;

const resolved = resolveMatches(data);

const expectations: Record<number, [string, string]> = {
  89: ["Paraguay", "France"],
  90: ["Canada", "Morocco"],
  91: ["Brazil", "Norway"],
  92: ["Mexico", "England"],
  93: ["Portugal", "Spain"],
  94: ["USA", "Belgium"],
  97: ["France", "Morocco"],
  98: ["Spain", "Belgium"],
  99: ["Norway", "England"],
};

let failed = 0;
for (const [id, [home, away]] of Object.entries(expectations)) {
  const m = resolved.find((match) => match.id === Number(id));
  if (!m) {
    console.error(`Missing match ${id}`);
    failed++;
    continue;
  }
  const ok = m.resolvedHome === home && m.resolvedAway === away;
  if (!ok) {
    console.error(
      `#${id} expected ${home} vs ${away}, got ${m.resolvedHome} vs ${m.resolvedAway}`,
    );
    failed++;
  }
}

console.log("Knockout bracket resolution:");
for (const id of Array.from({ length: 30 }, (_, i) => i + 73)) {
  const m = resolved.find((match) => match.id === id);
  if (!m) continue;
  const score = m.score ? `${m.score.home}-${m.score.away}` : "vs";
  const w = m.resolvedWinner ?? "-";
  console.log(
    `  #${String(id).padStart(3)} ${m.resolvedHome.padEnd(22)} ${score.padStart(5)} ${m.resolvedAway.padEnd(22)} winner=${w}`,
  );
}

if (failed > 0) {
  console.error(`\n${failed} assertion(s) failed`);
  process.exit(1);
}
console.log("\nAll bracket assertions passed.");
