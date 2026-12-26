import { JourneyCard } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type journeyCard from "../content/items/journey-card.ts";

export default function JourneyCardVariant({
  density,
  state,
  details,
}: CombinationOf<typeof journeyCard>) {
  return (
    <JourneyCard
      density={density}
      selected={state === "selected"}
      soldOut={state === "sold out"}
      defaultOpen={details === "open"}
      legs={[
        {
          mode: "train",
          line: "RJX 42",
          from: "Vienna",
          to: "Linz",
          leaves: "2026-12-28T21:10:00+01:00",
          arrives: "2026-12-28T22:25:00+01:00",
          delay: state === "delayed" ? 18 : undefined,
        },
        {
          mode: "bus",
          line: "Coach 7",
          from: "Linz",
          to: "Hamburg",
          leaves: "2026-12-28T22:50:00+01:00",
          arrives: "2026-12-29T08:25:00+01:00",
          cancelled: state === "cancelled",
        },
      ]}
      price="49.90"
      currency="EUR"
      className="w-lg max-w-full"
    />
  );
}
