import type { GroupStanding, Match } from "../types";
import { ANNEX_C_ROWS, ANNEX_C_WINNERS } from "./annex-c";

export type ThirdPlaceEntry = {
  group: string;
  standing: GroupStanding;
};

export type ThirdPlaceContext = {
  ranked: ThirdPlaceEntry[];
  qualifiedGroups: string[];
  annexMap: Map<string, string> | null;
  allGroupsComplete: boolean;
};

const BEST_THIRD = /^Best 3rd \((.+)\)$/;
const GROUP_WINNER = /^Group ([A-L]) Winner$/;

function sortKey(groups: string[]): string {
  return [...groups].sort().join("");
}

export function lookupAnnexC(qualifiedGroups: string[]): Map<string, string> | null {
  if (qualifiedGroups.length !== 8) return null;
  const key = sortKey(qualifiedGroups);
  const row = ANNEX_C_ROWS.find((entry) => sortKey([...entry]) === key);
  if (!row) return null;

  const map = new Map<string, string>();
  ANNEX_C_WINNERS.forEach((winner, index) => {
    map.set(winner, row[index]!);
  });
  return map;
}

export function parseBestThirdEligible(label: string): string[] | null {
  const match = label.match(BEST_THIRD);
  if (!match) return null;
  const inner = match[1]!.trim();
  if (inner.toLowerCase() === "various") return null;
  return inner.split("/").map((group) => group.trim());
}

export function computeThirdPlaceContext(
  standings: Record<string, GroupStanding[]>,
  matches: Match[],
): ThirdPlaceContext {
  const groupLetters = Object.keys(standings).sort();
  const ranked: ThirdPlaceEntry[] = groupLetters.map((group) => ({
    group,
    standing: standings[group]![2]!,
  }));

  ranked.sort(
    (a, b) =>
      b.standing.points - a.standing.points ||
      b.standing.goalDifference - a.standing.goalDifference ||
      b.standing.goalsFor - a.standing.goalsFor ||
      a.group.localeCompare(b.group),
  );

  const qualifiedGroups = ranked.slice(0, 8).map((entry) => entry.group);
  const allGroupsComplete = groupLetters.every((group) =>
    matches.filter((match) => match.group === group).every((match) => match.status === "finished"),
  );

  return {
    ranked,
    qualifiedGroups,
    annexMap: lookupAnnexC(qualifiedGroups),
    allGroupsComplete,
  };
}

export function resolveBestThirdSlot(
  label: string,
  winnerGroup: string,
  standings: Record<string, GroupStanding[]>,
  thirdPlace: ThirdPlaceContext,
): { team: string | null; status: "secured" | "projected" | "placeholder" } {
  if (!thirdPlace.annexMap) return { team: null, status: "placeholder" };

  const thirdGroup = thirdPlace.annexMap.get(winnerGroup);
  if (!thirdGroup) return { team: null, status: "placeholder" };

  const eligible = parseBestThirdEligible(label);
  if (eligible && !eligible.includes(thirdGroup)) {
    return { team: null, status: "placeholder" };
  }

  const team = standings[thirdGroup]?.[2]?.team;
  if (!team) return { team: null, status: "placeholder" };

  return {
    team,
    status: thirdPlace.allGroupsComplete ? "secured" : "projected",
  };
}

export function winnerGroupForBestThirdSlot(match: Match, side: "home" | "away"): string | null {
  const otherLabel = side === "home" ? match.away : match.home;
  const winnerMatch = otherLabel.match(GROUP_WINNER);
  return winnerMatch?.[1] ?? null;
}
