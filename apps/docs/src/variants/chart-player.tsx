"use client";

import { ChartPlayer, useChartPlayer } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/chart-player.ts";

const years = [2019, 2020, 2021, 2022, 2023, 2024, 2025];
const steps = { paused: 2, playing: 4, ended: 6 } as const;

export default function ChartPlayerVariant({ placement, size, state }: CombinationOf<typeof item>) {
  // A speed of 0 holds the picture still.
  const player = useChartPlayer({
    steps: years,
    step: steps[state],
    playing: state === "playing",
    speed: 0,
  });
  return (
    <div className={placement === "below" ? "w-md max-w-full" : "w-72 max-w-full"}>
      <ChartPlayer player={player} label="Year" placement={placement} size={size} />
    </div>
  );
}
