import type { GroupStanding, Match, ResolvedMatch, TeamSlotStatus, TournamentData } from "../types";
import {
  computeThirdPlaceContext,
  resolveBestThirdSlot,
  winnerGroupForBestThirdSlot,
  type ThirdPlaceContext,
} from "./third-place";

const GROUP_WINNER = /^Group ([A-L]) Winner$/;
const GROUP_RUNNER = /^Group ([A-L]) Runner-up$/;
const MATCH_WINNER = /^Winner (\d+)$/;
const MATCH_LOSER = /^Loser (\d+)$/;

function parseUtcOffset(offset: string): number {
  const sign = offset.startsWith("-") ? -1 : 1;
  const [hours] = offset.replace("+", "").replace("-", "").split(":");
  return sign * Number(hours);
}

export function matchKickoffUtcMs(match: Match): number {
  const [year, month, day] = match.date.split("-").map(Number);
  const [hour, minute] = match.time.split(":").map(Number);
  return Date.UTC(year, month - 1, day, hour - parseUtcOffset(match.utcOffset), minute);
}

export function localKickoffDateKey(match: Match): string {
  const kickoff = new Date(matchKickoffUtcMs(match));
  const year = kickoff.getFullYear();
  const month = String(kickoff.getMonth() + 1).padStart(2, "0");
  const day = String(kickoff.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatLocalDateKey(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

export function formatKickoff(match: Match, locale = undefined): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(matchKickoffUtcMs(match)));
}

export function formatDate(match: Match): string {
  const [year, month, day] = match.date.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

export function computeGroupStandings(
  groups: Record<string, string[]>,
  matches: Match[],
): Record<string, GroupStanding[]> {
  const standings: Record<string, GroupStanding[]> = {};

  for (const [group, teams] of Object.entries(groups)) {
    const table = new Map<string, GroupStanding>();
    for (const team of teams) {
      table.set(team, {
        team,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
        points: 0,
      });
    }

    for (const match of matches) {
      if (match.group !== group || match.status !== "finished" || !match.score) continue;
      const home = table.get(match.home);
      const away = table.get(match.away);
      if (!home || !away) continue;

      home.played += 1;
      away.played += 1;
      home.goalsFor += match.score.home;
      home.goalsAgainst += match.score.away;
      away.goalsFor += match.score.away;
      away.goalsAgainst += match.score.home;

      if (match.score.home > match.score.away) {
        home.won += 1;
        away.lost += 1;
        home.points += 3;
      } else if (match.score.home < match.score.away) {
        away.won += 1;
        home.lost += 1;
        away.points += 3;
      } else {
        home.drawn += 1;
        away.drawn += 1;
        home.points += 1;
        away.points += 1;
      }
    }

    standings[group] = [...table.values()]
      .map((row) => ({
        ...row,
        goalDifference: row.goalsFor - row.goalsAgainst,
      }))
      .sort((a, b) => b.points - a.points || b.goalDifference - a.goalDifference || b.goalsFor - a.goalsFor);
  }

  return standings;
}

type ResolvedTeamSlot = {
  label: string;
  status: TeamSlotStatus;
};

type ResolutionContext = {
  matchesById: Map<number, Match | ResolvedMatch>;
  standings: Record<string, GroupStanding[]>;
  allMatches: Match[];
  thirdPlace: ThirdPlaceContext;
};

function groupIsComplete(group: string, matches: Match[]): boolean {
  const groupMatches = matches.filter((match) => match.group === group);
  return groupMatches.length > 0 && groupMatches.every((match) => match.status === "finished");
}

function resolveSides(
  source: Match | ResolvedMatch,
  ctx: ResolutionContext,
): { home: string; away: string } {
  return {
    home: resolveTeamSlot(source.home, source, "home", ctx).label,
    away: resolveTeamSlot(source.away, source, "away", ctx).label,
  };
}

/** Pick the winning team from a finished knockout (or group) match. */
function winnerFromFinishedMatch(
  source: Match | ResolvedMatch,
  ctx: ResolutionContext,
): string | null {
  if (source.status !== "finished" || !source.score) return null;
  const { home, away } = resolveSides(source, ctx);
  const { home: homeGoals, away: awayGoals } = source.score;
  if (homeGoals > awayGoals) return home;
  if (awayGoals > homeGoals) return away;
  if (source.winner === source.home) return home;
  if (source.winner === source.away) return away;
  return null;
}

function loserFromFinishedMatch(
  source: Match | ResolvedMatch,
  ctx: ResolutionContext,
): string | null {
  const winner = winnerFromFinishedMatch(source, ctx);
  if (!winner) return null;
  const { home, away } = resolveSides(source, ctx);
  return winner === home ? away : home;
}

function resolveTeamSlot(
  label: string,
  match: Match,
  side: "home" | "away",
  ctx: ResolutionContext,
): ResolvedTeamSlot {
  const { matchesById, standings, allMatches, thirdPlace } = ctx;

  const winnerMatch = label.match(MATCH_WINNER);
  if (winnerMatch) {
    const source = matchesById.get(Number(winnerMatch[1]));
    if (!source) return { label, status: "placeholder" };
    const team = winnerFromFinishedMatch(source, ctx);
    return team ? { label: team, status: "secured" } : { label, status: "placeholder" };
  }

  const loserMatch = label.match(MATCH_LOSER);
  if (loserMatch) {
    const source = matchesById.get(Number(loserMatch[1]));
    if (!source) return { label, status: "placeholder" };
    const team = loserFromFinishedMatch(source, ctx);
    return team ? { label: team, status: "secured" } : { label, status: "placeholder" };
  }

  const groupWinner = label.match(GROUP_WINNER);
  if (groupWinner) {
    const leader = standings[groupWinner[1]]?.[0]?.team;
    return leader
      ? { label: leader, status: groupIsComplete(groupWinner[1], allMatches) ? "secured" : "projected" }
      : { label, status: "placeholder" };
  }

  const groupRunner = label.match(GROUP_RUNNER);
  if (groupRunner) {
    const runner = standings[groupRunner[1]]?.[1]?.team;
    return runner
      ? { label: runner, status: groupIsComplete(groupRunner[1], allMatches) ? "secured" : "projected" }
      : { label, status: "placeholder" };
  }

  if (label.startsWith("Best 3rd")) {
    const winnerGroup = winnerGroupForBestThirdSlot(match, side);
    if (!winnerGroup) return { label, status: "placeholder" };
    const resolved = resolveBestThirdSlot(label, winnerGroup, standings, thirdPlace);
    return resolved.team
      ? { label: resolved.team, status: resolved.status }
      : { label, status: "placeholder" };
  }

  return { label, status: "secured" };
}

export function resolveMatches(data: TournamentData): ResolvedMatch[] {
  const matchesById = new Map<number, Match | ResolvedMatch>(
    data.matches.map((match) => [match.id, match]),
  );
  const standings = computeGroupStandings(data.groups, data.matches);
  const thirdPlace = computeThirdPlaceContext(standings, data.matches);
  const ctx: ResolutionContext = { matchesById, standings, allMatches: data.matches, thirdPlace };

  const resolved = data.matches.map((match) => {
    const home = resolveTeamSlot(match.home, match, "home", ctx);
    const away = resolveTeamSlot(match.away, match, "away", ctx);

    return {
      ...match,
      resolvedHome: home.label,
      resolvedAway: away.label,
      resolvedWinner: winnerFromFinishedMatch(match, ctx),
      resolvedHomeStatus: home.status,
      resolvedAwayStatus: away.status,
    };
  });

  return resolved;
}

export function getFinishedMatches(matches: ResolvedMatch[]): ResolvedMatch[] {
  return matches.filter((match) => match.status === "finished").sort((a, b) => b.id - a.id);
}

export function getUpcomingMatches(matches: ResolvedMatch[]): ResolvedMatch[] {
  return matches
    .filter((match) => match.status === "scheduled")
    .sort((a, b) => matchKickoffUtcMs(a) - matchKickoffUtcMs(b) || a.id - b.id);
}

export function getKnockoutMatches(matches: ResolvedMatch[]): ResolvedMatch[] {
  return matches.filter((match) => match.id >= 73).sort((a, b) => a.id - b.id);
}

export function scoreLabel(match: Match): string {
  if (!match.score) return "—";
  return `${match.score.home} – ${match.score.away}`;
}

export const KNOCKOUT_ROUNDS = [
  "Round of 32",
  "Round of 16",
  "Quarter-finals",
  "Semi-finals",
  "Third Place",
  "Final",
] as const;

export function groupMatchesByRound(matches: ResolvedMatch[]): Record<string, ResolvedMatch[]> {
  const grouped: Record<string, ResolvedMatch[]> = {};
  for (const round of KNOCKOUT_ROUNDS) grouped[round] = [];
  for (const match of matches) {
    if (match.id >= 73) grouped[match.round]?.push(match);
  }
  return grouped;
}

export function isPlaceholder(name: string): boolean {
  return (
    name.startsWith("Group ") ||
    name.startsWith("Winner ") ||
    name.startsWith("Loser ") ||
    name.startsWith("Best 3rd")
  );
}

export function teamIsoCode(team: string): string | null {
  const map: Record<string, string> = {
    Mexico: "MX",
    "South Africa": "ZA",
    "South Korea": "KR",
    Czechia: "CZ",
    Canada: "CA",
    "Bosnia & Herzegovina": "BA",
    Qatar: "QA",
    Switzerland: "CH",
    Brazil: "BR",
    Morocco: "MA",
    Haiti: "HT",
    Scotland: "GB-SCT",
    USA: "US",
    Paraguay: "PY",
    Australia: "AU",
    Türkiye: "TR",
    Germany: "DE",
    Curaçao: "CW",
    "Côte d'Ivoire": "CI",
    Ecuador: "EC",
    Netherlands: "NL",
    Japan: "JP",
    Sweden: "SE",
    Tunisia: "TN",
    Belgium: "BE",
    Egypt: "EG",
    Iran: "IR",
    "New Zealand": "NZ",
    Spain: "ES",
    "Cabo Verde": "CV",
    "Saudi Arabia": "SA",
    Uruguay: "UY",
    France: "FR",
    Senegal: "SN",
    Iraq: "IQ",
    Norway: "NO",
    Argentina: "AR",
    Algeria: "DZ",
    Austria: "AT",
    Jordan: "JO",
    Portugal: "PT",
    "DR Congo": "CD",
    Uzbekistan: "UZ",
    Colombia: "CO",
    England: "GB-ENG",
    Croatia: "HR",
    Ghana: "GH",
    Panama: "PA",
  };
  return map[team] ?? null;
}

const ENGLAND_FLAG = String.fromCodePoint(0x1f3f4, 0xe0067, 0xe0062, 0xe0065, 0xe006e, 0xe0067, 0xe007f);
const SCOTLAND_FLAG = String.fromCodePoint(0x1f3f4, 0xe0067, 0xe0062, 0xe0073, 0xe0063, 0xe0074, 0xe007f);

/** Explicit overrides; null = no flag shown. */
const TEAM_FLAGS: Record<string, string | null> = {
  Canada: null,
  England: ENGLAND_FLAG,
  Scotland: SCOTLAND_FLAG,
};

export function flagEmoji(team: string): string {
  if (team in TEAM_FLAGS) {
    return TEAM_FLAGS[team] ?? "";
  }

  const iso = teamIsoCode(team);
  if (!iso || iso.includes("-")) return "";

  const code = iso.slice(0, 2).toUpperCase();
  return String.fromCodePoint(...[...code].map((c) => 127397 + c.charCodeAt(0)));
}
