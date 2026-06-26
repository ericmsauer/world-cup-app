export type MatchStatus = "scheduled" | "finished";

export type Score = {
  home: number;
  away: number;
};

export type Scorer = {
  team: "home" | "away";
  player: string;
  minute: number | string | null;
  type?: string;
};

export type Match = {
  id: number;
  round: string;
  group: string | null;
  date: string;
  time: string;
  utcOffset: string;
  home: string;
  away: string;
  venue: string;
  status: MatchStatus;
  score: Score | null;
  winner: string | null;
  nextMatchId?: number | null;
  scorers?: Scorer[];
};

export type TournamentData = {
  tournament: string;
  hostCountries: string[];
  format: {
    teams: number;
    groups: number;
    groupStageMatches: number;
    knockoutMatches: number;
    totalMatches: number;
  };
  groups: Record<string, string[]>;
  matches: Match[];
};

export type GroupStanding = {
  team: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
};

export type ResolvedMatch = Match & {
  resolvedHome: string;
  resolvedAway: string;
  resolvedWinner: string | null;
  resolvedHomeStatus: TeamSlotStatus;
  resolvedAwayStatus: TeamSlotStatus;
};

export type TeamSlotStatus = "secured" | "projected" | "placeholder";
