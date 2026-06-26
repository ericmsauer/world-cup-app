import { MatchCard, TeamName } from "../components/MatchCard";
import { data } from "../components/Layout";
import { getGroupStageMatches } from "../lib/bracket";
import {
  computeGroupStandings,
  formatKickoff,
  resolveMatches,
  scoreLabel,
} from "../lib/tournament";

export function GroupStagePage() {
  const resolved = resolveMatches(data);
  const standings = computeGroupStandings(data.groups, data.matches);
  const groups = Object.keys(data.groups).sort();

  return (
    <section className="page">
      <header className="page-header">
        <h1>Group Stage</h1>
        <p>
          12 groups · {groups.length * 4} teams ·{" "}
          {resolved.filter((m) => m.group && m.status === "finished").length} of 72 group matches played
        </p>
      </header>

      <div className="group-stage-grid">
        {groups.map((group) => {
          const rows = standings[group] ?? [];
          const fixtures = getGroupStageMatches(resolved, group);
          const played = fixtures.filter((match) => match.status === "finished").length;

          return (
            <section key={group} className="group-stage-card">
              <h2>Group {group}</h2>

              <table className="group-standings-table">
                <thead>
                  <tr>
                    <th>Team</th>
                    <th>P</th>
                    <th>W</th>
                    <th>D</th>
                    <th>L</th>
                    <th>GD</th>
                    <th>Pts</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => (
                    <tr key={row.team} className={index < 2 ? "group-qualified" : index === 2 ? "group-third" : ""}>
                      <td>
                        <TeamName name={row.team} />
                      </td>
                      <td>{row.played}</td>
                      <td>{row.won}</td>
                      <td>{row.drawn}</td>
                      <td>{row.lost}</td>
                      <td>{row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}</td>
                      <td>{row.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <details className="group-fixtures-panel">
                <summary className="group-fixtures-toggle">
                  <span>Match history</span>
                  <span className="group-fixtures-meta">
                    {played}/{fixtures.length} played
                  </span>
                </summary>
                <div className="group-fixtures">
                  {fixtures.map((match) => (
                    <MatchCard
                      key={match.id}
                      matchNumber={match.id}
                      round={`Group ${group}`}
                      home={match.resolvedHome}
                      away={match.resolvedAway}
                      score={match.status === "finished" ? scoreLabel(match) : undefined}
                      dateLabel={formatKickoff(match)}
                      venue={match.venue}
                      winner={match.resolvedWinner}
                      compact
                    />
                  ))}
                </div>
              </details>
            </section>
          );
        })}
      </div>
    </section>
  );
}
