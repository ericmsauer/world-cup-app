import { MatchCard } from "../components/MatchCard";
import { data } from "../components/Layout";
import {
  formatKickoff,
  formatLocalDateKey,
  getUpcomingMatches,
  localKickoffDateKey,
  matchKickoffUtcMs,
  resolveMatches,
} from "../lib/tournament";

export function UpcomingPage() {
  const resolved = resolveMatches(data);
  const upcoming = getUpcomingMatches(resolved);

  const grouped = upcoming.reduce<Record<string, typeof upcoming>>((acc, match) => {
    const key = localKickoffDateKey(match);
    acc[key] ??= [];
    acc[key].push(match);
    return acc;
  }, {});

  const sortedDays = Object.keys(grouped).sort();

  return (
    <section className="page">
      <header className="page-header">
        <h1>Upcoming Fixtures</h1>
        <p>
          {upcoming.length} matches remaining. Kickoff times shown in your local timezone (
          {Intl.DateTimeFormat().resolvedOptions().timeZone}).
        </p>
      </header>

      {upcoming.length === 0 ? (
        <p className="empty-state">The tournament is complete.</p>
      ) : (
        sortedDays.map((dateKey) => {
          const matches = grouped[dateKey].sort(
            (a, b) => matchKickoffUtcMs(a) - matchKickoffUtcMs(b) || a.id - b.id,
          );

          return (
            <section key={dateKey} className="upcoming-day">
              <h2>{formatLocalDateKey(dateKey)}</h2>
              <div className="match-list">
                {matches.map((match) => (
                  <MatchCard
                    key={match.id}
                    matchNumber={match.id}
                    round={match.group ? `Group ${match.group}` : match.round}
                    home={match.resolvedHome}
                    away={match.resolvedAway}
                    dateLabel={formatKickoff(match)}
                    venue={match.venue}
                  />
                ))}
              </div>
            </section>
          );
        })
      )}
    </section>
  );
}
