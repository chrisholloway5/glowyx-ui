import { JourneyCard, type JourneyCardLeg } from "glowyx-ui";
import { useState } from "react";

const day: JourneyCardLeg = {
  mode: "train",
  line: "RJX 42",
  from: "Vienna",
  to: "Linz",
  leaves: "2026-12-24T21:10:00+01:00",
  arrives: "2026-12-24T22:25:00+01:00",
};
const night: JourneyCardLeg = {
  mode: "bus",
  line: "Coach 7",
  from: "Linz",
  to: "Hamburg",
  leaves: "2026-12-24T22:50:00+01:00",
  arrives: "2026-12-25T08:25:00+01:00",
};

export function List() {
  const [chosen, setChosen] = useState(0);
  return (
    <div style={{ display: "grid", gap: 12, maxWidth: 640, padding: 16 }}>
      {[1, 2, 3].map((id) => (
        <JourneyCard
          key={id}
          id={`card-${id}`}
          locale="en-GB"
          legs={[day, night]}
          price="49.90"
          currency="EUR"
          selected={chosen === id}
          onSelectedChange={(selected) => setChosen(selected ? id : 0)}
        />
      ))}
    </div>
  );
}

export const Days = () => (
  <div style={{ maxWidth: 640, padding: 16 }}>
    <JourneyCard locale="en-US" legs={[day, night]} showDate />
  </div>
);

/** One word of forty wide letters. */
const wide = "W".repeat(40);

export const Narrow = () => (
  <div id="narrow" style={{ display: "grid", gap: 16, width: 220 }}>
    {(["comfortable", "compact"] as const).map((density) => (
      <JourneyCard
        key={density}
        density={density}
        locale="en-US"
        defaultOpen
        showDate
        legs={[
          { ...day, from: wide, line: wide, fromDetail: wide, note: wide, delay: 20 },
          { ...night, to: wide, carrier: wide, delay: 95 },
        ]}
        badges={["Cheapest", "Night train"]}
        price="123456.90"
        priceNote={wide}
        currency="EUR"
        onSelectedChange={() => {}}
      />
    ))}
  </div>
);
