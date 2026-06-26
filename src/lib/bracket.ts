import type { ResolvedMatch } from "../types";

export type BracketRound = {
  key: string;
  label: string;
  shortLabel: string;
};

export const BRACKET_ROUNDS: BracketRound[] = [
  { key: "Round of 32", label: "Round of 32", shortLabel: "R32" },
  { key: "Round of 16", label: "Round of 16", shortLabel: "R16" },
  { key: "Quarter-finals", label: "Quarterfinals", shortLabel: "QF" },
  { key: "Semi-finals", label: "Semifinals", shortLabel: "SF" },
];

export const FINAL_ROUND: BracketRound = {
  key: "Final",
  label: "Final",
  shortLabel: "Final",
};

export const THIRD_PLACE_ROUND: BracketRound = {
  key: "Third Place",
  label: "3rd Place",
  shortLabel: "3rd",
};

export const SLOT_HEIGHT = 90;
export const SLOT_GAP = 12;
/** Center-to-center spacing between adjacent Round of 32 slots. */
export const SLOT_UNIT = SLOT_HEIGHT + SLOT_GAP;

const ROUND_DISPLAY_ORDER: Record<string, number[]> = {
  "Round of 32": [74, 77, 73, 75, 83, 84, 81, 82, 76, 78, 79, 80, 86, 88, 85, 87],
  "Round of 16": [89, 90, 93, 94, 91, 92, 95, 96],
  "Quarter-finals": [97, 98, 99, 100],
  "Semi-finals": [101, 102],
};

/** First-round matches per side (half of Round of 32). */
export const BRACKET_SIDE_R32_COUNT = 8;

export function splitRoundMatches(
  matches: ResolvedMatch[],
  roundKey: string,
): { left: ResolvedMatch[]; right: ResolvedMatch[] } {
  const order = ROUND_DISPLAY_ORDER[roundKey];
  if (!order?.length) {
    return { left: matches, right: [] };
  }

  const half = order.length / 2;
  const byId = new Map(matches.map((match) => [match.id, match]));
  const left = order.slice(0, half).flatMap((id) => {
    const match = byId.get(id);
    return match ? [match] : [];
  });
  const right = order.slice(half).flatMap((id) => {
    const match = byId.get(id);
    return match ? [match] : [];
  });
  return { left, right };
}

export function bracketSlotTop(roundIndex: number, matchIndex: number): number {
  const half = SLOT_UNIT / 2;
  return (2 ** (roundIndex + 1) * matchIndex + 2 ** roundIndex) * half - half;
}

export function bracketColumnHeight(firstRoundMatchCount: number): number {
  if (firstRoundMatchCount === 0) return 0;
  const lastIndex = firstRoundMatchCount - 1;
  return bracketSlotTop(0, lastIndex) + SLOT_HEIGHT + SLOT_GAP;
}

export function groupKnockoutByRound(
  matches: ResolvedMatch[],
): Map<string, ResolvedMatch[]> {
  const map = new Map<string, ResolvedMatch[]>();
  for (const match of matches) {
    if (match.id < 73) continue;
    const list = map.get(match.round) ?? [];
    list.push(match);
    map.set(match.round, list);
  }
  for (const [, list] of map) {
    list.sort((a, b) => {
      const order = ROUND_DISPLAY_ORDER[a.round];
      if (!order) return a.id - b.id;
      return order.indexOf(a.id) - order.indexOf(b.id);
    });
  }
  return map;
}

export function getGroupStageMatches(
  matches: ResolvedMatch[],
  group: string,
): ResolvedMatch[] {
  return matches
    .filter((match) => match.group === group)
    .sort((a, b) => a.id - b.id);
}
