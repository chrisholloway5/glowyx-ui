"use client";

import { JourneyCard } from "glowyx-ui";
import { useState } from "react";

const trains = [
  { line: "RJX 42", leaves: "10:30", arrives: "12:52", price: "34.90", badges: ["Fastest"] },
  { line: "IC 540", leaves: "10:55", arrives: "13:49", price: "19.90", badges: ["Cheapest"] },
  { line: "RJ 744", leaves: "11:30", arrives: "13:58", price: "29.90", soldOut: true },
];

export default function JourneyCardBasic() {
  const [chosen, setChosen] = useState<string | null>("IC 540");

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      {trains.map(({ line, leaves, arrives, ...train }) => (
        <JourneyCard
          key={line}
          legs={[
            {
              mode: "train",
              line,
              from: "Vienna",
              fromDetail: "Platform 8",
              to: "Salzburg",
              leaves: `2026-12-28T${leaves}:00+01:00`,
              arrives: `2026-12-28T${arrives}:00+01:00`,
            },
          ]}
          currency="EUR"
          priceNote="2nd class, 1 adult"
          selected={chosen === line}
          onSelectedChange={(selected) => setChosen(selected ? line : null)}
          {...train}
        />
      ))}
    </div>
  );
}
