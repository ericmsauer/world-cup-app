import { KnockoutBracket } from "../components/KnockoutBracket";
import { data } from "../components/Layout";
import { getKnockoutMatches, resolveMatches } from "../lib/tournament";

export function BracketPage() {
  const resolved = resolveMatches(data);
  const knockout = getKnockoutMatches(resolved);
  const finished = knockout.filter((m) => m.status === "finished").length;

  return (
    <section className="page page-bracket">
      <header className="page-header">
        <h1>Knockout Bracket</h1>
        <p>
          Round of 32 through the Final · {finished} of {knockout.length} knockout matches played
        </p>
      </header>

      <KnockoutBracket data={data} />
    </section>
  );
}
