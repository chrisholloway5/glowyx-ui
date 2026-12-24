"use client";

import { BarRaceChart } from "glowyx-ui";
import { AppleIcon, BananaIcon, CherryIcon, CitrusIcon, GrapeIcon } from "lucide-react";

/** Tonnes sold at a market in each month of a year. */
const sold = {
  Apples: [41, 38, 33, 27, 21, 16, 14, 25, 52, 61, 55, 47],
  Oranges: [58, 55, 49, 38, 24, 15, 12, 11, 14, 22, 39, 56],
  Bananas: [30, 31, 31, 32, 30, 28, 27, 28, 30, 31, 31, 30],
  Cherries: [null, null, null, null, 9, 44, 63, 21, null, null, null, null],
  Grapes: [6, 5, 5, 6, 8, 13, 22, 47, 58, 40, 17, 9],
};
const rows = Object.entries(sold).flatMap(([fruit, tonnes]) =>
  tonnes.map((amount, i) => ({
    fruit,
    month: `2025-${String(i + 1).padStart(2, "0")}`,
    tonnes: amount,
  })),
);

export default function BarRaceChartMonths() {
  return (
    <BarRaceChart
      data={rows}
      index="month"
      indexScale="time"
      nameKey="fruit"
      valueKey="tonnes"
      valueLabel="Tonnes"
      timeLabel="Month"
      top={4}
      loop
      icons={{
        Apples: <AppleIcon />,
        Oranges: <CitrusIcon />,
        Bananas: <BananaIcon />,
        Cherries: <CherryIcon />,
        Grapes: <GrapeIcon />,
      }}
      colors={{
        Apples: "var(--chart-7, oklch(0.585 0.132 160))",
        Oranges: "var(--chart-2)",
        Bananas: "var(--chart-3)",
        Cherries: "var(--chart-6, oklch(0.56 0.15 5))",
        Grapes: "var(--chart-5)",
      }}
      label="The four fruits that sell best, month by month"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
