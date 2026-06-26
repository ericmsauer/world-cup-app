import { flagEmoji, isPlaceholder } from "../lib/tournament";

type TeamNameProps = {
  name: string;
  winner?: boolean;
};

export function TeamName({ name, winner = false }: TeamNameProps) {
  const placeholder = isPlaceholder(name);
  const flag = !placeholder ? flagEmoji(name) : "";
  return (
    <span className={`team-name ${winner ? "team-winner" : ""} ${placeholder ? "team-placeholder" : ""}`}>
      {flag && <span className="team-flag">{flag}</span>}
      {name}
    </span>
  );
}

type MatchCardProps = {
  matchNumber: number;
  round: string;
  home: string;
  away: string;
  score?: string;
  dateLabel?: string;
  venue?: string;
  winner?: string | null;
  compact?: boolean;
};

export function MatchCard({
  matchNumber,
  round,
  home,
  away,
  score,
  dateLabel,
  venue,
  winner,
  compact = false,
}: MatchCardProps) {
  return (
    <article className={`match-card ${compact ? "match-card-compact" : ""}`}>
      <div className="match-card-meta">
        <span className="match-number">#{matchNumber}</span>
        <span className="match-round">{round}</span>
        {dateLabel && <span className="match-date">{dateLabel}</span>}
      </div>
      <div className="match-card-teams">
        <TeamName name={home} winner={winner === home} />
        <span className="match-score">{score ?? "vs"}</span>
        <TeamName name={away} winner={winner === away} />
      </div>
      {venue && <p className="match-venue">{venue}</p>}
    </article>
  );
}
