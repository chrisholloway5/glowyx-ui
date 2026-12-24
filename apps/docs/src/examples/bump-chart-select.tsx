"use client";

import { BumpChart } from "glowyx-ui";
import { useState } from "react";

const laps = [
  { lap: "Lap 1", vega: 92.4, orion: 91.8, lyra: 93.1, corvus: 92.9 },
  { lap: "Lap 2", vega: 90.7, orion: 91.2, lyra: 91.9, corvus: 92.2 },
  { lap: "Lap 3", vega: 90.1, orion: 90.9, lyra: 89.8, corvus: 91.7 },
  { lap: "Lap 4", vega: 89.9, orion: 90.6, lyra: 89.4, corvus: 90.2 },
];
const drivers = [
  { key: "vega", label: "Vega" },
  { key: "orion", label: "Orion" },
  { key: "lyra", label: "Lyra" },
  { key: "corvus", label: "Corvus" },
] as const;

export default function BumpChartSelect() {
  const [driver, setDriver] = useState<string | null>("lyra");
  return (
    <BumpChart
      data={laps}
      index="lap"
      series={drivers}
      order="lowest"
      format={{ style: "unit", unit: "second", minimumFractionDigits: 1 }}
      value={driver}
      onValueChange={setDriver}
      text={{
        choose: "Point at a driver to follow it",
        select: "Follow {name}",
        deselect: "Unfollow {name}",
      }}
      label="Places by lap time, the fastest first"
      className="w-full max-w-lg"
    />
  );
}
