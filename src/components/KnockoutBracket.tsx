import {
  BRACKET_ROUNDS,
  BRACKET_SIDE_R32_COUNT,
  FINAL_ROUND,
  SLOT_HEIGHT,
  SLOT_UNIT,
  THIRD_PLACE_ROUND,
  bracketColumnHeight,
  bracketSlotTop,
  groupKnockoutByRound,
  splitRoundMatches,
} from "../lib/bracket";
import { resolveMatches } from "../lib/tournament";
import type { TournamentData } from "../types";
import { BracketSlot } from "./BracketSlot";

type KnockoutBracketProps = {
  data: TournamentData;
};

type BracketSide = "left" | "right";

type BracketRoundColumnProps = {
  side: BracketSide;
  roundLabel: string;
  roundIndex: number;
  matches: ReturnType<typeof resolveMatches>;
  columnHeight: number;
};

function BracketRoundColumn({
  side,
  roundLabel,
  roundIndex,
  matches,
  columnHeight,
}: BracketRoundColumnProps) {
  const isOuterRightColumn = side === "right" && roundIndex === 0;

  return (
    <section className={`knockout-bracket-column knockout-bracket-column-${side}`}>
      <h3 className="knockout-bracket-round-title">{roundLabel}</h3>
      <div className="knockout-bracket-round-body" style={{ height: columnHeight }}>
        {matches.map((match, matchIndex) => (
          <div
            key={match.id}
            className="knockout-bracket-slot-wrap"
            style={{ top: bracketSlotTop(roundIndex, matchIndex), minHeight: SLOT_HEIGHT }}
          >
            {side === "left" && <div className="knockout-bracket-connector knockout-bracket-connector-out" />}
            {side === "right" && !isOuterRightColumn && (
              <div className="knockout-bracket-connector knockout-bracket-connector-in" />
            )}
            <BracketSlot match={match} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function KnockoutBracket({ data }: KnockoutBracketProps) {
  const resolved = resolveMatches(data);
  const byRound = groupKnockoutByRound(resolved);
  const columnHeight = bracketColumnHeight(BRACKET_SIDE_R32_COUNT);

  const finalMatch = byRound.get("Final")?.[0];
  const thirdMatch = byRound.get("Third Place")?.[0];

  return (
    <div className="knockout-bracket">
      <div className="knockout-bracket-scroll">
        <div className="knockout-bracket-columns" style={{ minHeight: columnHeight }}>
          {BRACKET_ROUNDS.map((round, roundIndex) => {
            const { left } = splitRoundMatches(byRound.get(round.key) ?? [], round.key);
            return (
              <BracketRoundColumn
                key={`left-${round.key}`}
                side="left"
                roundLabel={round.label}
                roundIndex={roundIndex}
                matches={left}
                columnHeight={columnHeight}
              />
            );
          })}

          <section className="knockout-bracket-column knockout-bracket-column-finals">
            <h3 className="knockout-bracket-round-title">3rd Place &amp; Final</h3>
            <div className="knockout-bracket-finals-stack" style={{ height: columnHeight }}>
              {thirdMatch && (
                <div
                  className="knockout-bracket-finals-block knockout-bracket-finals-third"
                  style={{ top: bracketSlotTop(3, 0) + SLOT_UNIT * 2, minHeight: SLOT_HEIGHT }}
                >
                  <p className="knockout-bracket-finals-label">{THIRD_PLACE_ROUND.label}</p>
                  <BracketSlot match={thirdMatch} showMeta={false} />
                </div>
              )}
              {finalMatch && (
                <div
                  className="knockout-bracket-finals-block knockout-bracket-finals-main"
                  style={{ top: bracketSlotTop(3, 0), minHeight: SLOT_HEIGHT }}
                >
                  <p className="knockout-bracket-finals-label">{FINAL_ROUND.label}</p>
                  <BracketSlot match={finalMatch} highlight showMeta={false} />
                </div>
              )}
            </div>
          </section>

          {[...BRACKET_ROUNDS].reverse().map((round, reverseIndex) => {
            const roundIndex = BRACKET_ROUNDS.length - 1 - reverseIndex;
            const { right } = splitRoundMatches(byRound.get(round.key) ?? [], round.key);
            return (
              <BracketRoundColumn
                key={`right-${round.key}`}
                side="right"
                roundLabel={round.label}
                roundIndex={roundIndex}
                matches={right}
                columnHeight={columnHeight}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
