"use client";

import { ChartPlayer, DonutChart, useChartPlayer } from "glowyx-ui";

const hours = Array.from({ length: 16 }, (_, i) => `${String(i + 7).padStart(2, "0")}:00`);
const gates = ["North", "East", "South", "West"];

/** Visitors at a gate: a rush in the morning, a longer one after work. */
const visitors = (gate: number, hour: number) =>
  Math.round(
    20 + 90 * Math.exp(-((hour - 2 - gate / 2) ** 2) / 3) + 70 * Math.exp(-((hour - 10) ** 2) / 8),
  );

export default function ChartPlayerSpeeds() {
  const player = useChartPlayer({ steps: hours, defaultSpeed: 2, loop: true });
  const rows = gates.map((gate, i) => ({ gate, visitors: visitors(i, player.step) }));

  return (
    <div ref={player.ref} className="flex w-full max-w-md flex-col gap-2">
      <DonutChart
        data={rows}
        index="gate"
        series={{ key: "visitors", label: "Visitors" }}
        label={`Visitors at each gate at ${hours[player.step]}`}
        locale="en-US"
      />
      <ChartPlayer
        player={player}
        label="Hour"
        speeds={[1, 2, 4]}
        formatSpeed={(speed) => ({ 1: "Slow", 2: "Normal", 4: "Fast" })[speed] ?? `${speed}×`}
      />
    </div>
  );
}
