import { flagEmoji, isPlaceholder, scoreLabel } from "../lib/tournament";
import type { ResolvedMatch, TeamSlotStatus } from "../types";

type BracketSlotProps = {
  match: ResolvedMatch;
  highlight?: boolean;
  showMeta?: boolean;
};

function teamScore(match: ResolvedMatch, side: "home" | "away"): string {
  if (!match.score) return "";
  return String(match.score[side]);
}

function isWinner(match: ResolvedMatch, team: string): boolean {
  return match.status === "finished" && match.resolvedWinner === team;
}

export function BracketSlot({ match, highlight = false, showMeta = true }: BracketSlotProps) {
  const finished = match.status === "finished";

  return (
    <article className={`bracket-slot ${highlight ? "bracket-slot-highlight" : ""} ${finished ? "bracket-slot-finished" : ""}`}>
      {showMeta && (
        <div className="bracket-slot-meta">
          <span>#{match.id}</span>
          <span>{match.round === "Third Place" ? "3rd Place" : match.round === "Final" ? "Final" : match.round}</span>
        </div>
      )}
      <div className="bracket-slot-rows">
        <TeamRow
          name={match.resolvedHome}
          score={teamScore(match, "home")}
          winner={isWinner(match, match.resolvedHome)}
          status={match.resolvedHomeStatus}
        />
        <TeamRow
          name={match.resolvedAway}
          score={teamScore(match, "away")}
          winner={isWinner(match, match.resolvedAway)}
          status={match.resolvedAwayStatus}
        />
      </div>
    </article>
  );
}

function TeamRow({
  name,
  score,
  winner,
  status,
}: {
  name: string;
  score: string;
  winner: boolean;
  status: TeamSlotStatus;
}) {
  const placeholder = isPlaceholder(name);
  const flag = !placeholder ? flagEmoji(name) : "";
  const showStatus = !placeholder && score === "";
  return (
    <div
      className={`bracket-team-row bracket-team-${status} ${winner ? "bracket-team-winner" : ""} ${
        placeholder ? "bracket-team-placeholder" : ""
      }`}
    >
      <span className="bracket-team-label">
        {flag && <span className="bracket-team-flag">{flag}</span>}
        <span className="bracket-team-name">{shortTeamName(name)}</span>
      </span>
      {showStatus && (
        <span className="bracket-team-status">
          {status === "projected" ? "Current" : "Secured"}
        </span>
      )}
      {score !== "" && <span className="bracket-team-score">{score}</span>}
    </div>
  );
}

function shortTeamName(name: string): string {
  if (name.startsWith("Best 3rd")) return "Best 3rd";
  if (name.startsWith("Group ")) {
    return name.replace("Group ", "").replace(" Winner", "W").replace(" Runner-up", "2");
  }
  if (name.startsWith("Winner ")) return `W${name.replace("Winner ", "")}`;
  if (name.startsWith("Loser ")) return `L${name.replace("Loser ", "")}`;
  if (name.length > 18) return `${name.slice(0, 16)}…`;
  return name;
}

export function BracketSlotScore(match: ResolvedMatch): string {
  return match.score ? scoreLabel(match) : "–";
}
