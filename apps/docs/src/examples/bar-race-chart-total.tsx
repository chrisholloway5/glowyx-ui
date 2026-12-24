"use client";

import { BarRaceChart } from "glowyx-ui";

const quarters = ["Q1 2024", "Q2 2024", "Q3 2024", "Q4 2024", "Q1 2025", "Q2 2025", "Q3 2025"];
const revenue = {
  Subscriptions: [118_000, 131_000, 149_000, 172_000, 198_000, 226_000, 259_000],
  Hardware: [164_000, 158_000, 171_000, 214_000, 149_000, 153_000, 160_000],
  Training: [72_000, 81_000, 78_000, 90_000, 104_000, 112_000, 109_000],
  Support: [54_000, 58_000, 63_000, 66_000, 71_000, 77_000, 84_000],
  Marketplace: [null, null, 12_000, 41_000, 86_000, 134_000, 178_000],
};

const rows = Object.entries(revenue).flatMap(([line, amounts]) =>
  amounts.map((amount, i) => ({ line, quarter: quarters[i], amount })),
);

export default function BarRaceChartTotal() {
  return (
    <BarRaceChart
      data={rows}
      index="quarter"
      nameKey="line"
      valueKey="amount"
      valueLabel="Revenue"
      timeLabel="Quarter"
      labels="beside"
      total
      totalLabel="All lines"
      format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
      label="Revenue by line of business"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
