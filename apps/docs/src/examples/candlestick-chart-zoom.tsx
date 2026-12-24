"use client";

import { CandlestickChart, Toggle, ToggleGroup } from "glowyx-ui";
import { useState } from "react";

/** Invented prices: a slow wave, a faster one, and some noise. Weekdays only, as a market has them. */
function pricesOf(days: number) {
  const rows: {
    day: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
  }[] = [];
  let close = 60;
  for (let i = 0; rows.length < days; i++) {
    const date = new Date(Date.UTC(2023, 2, 1 + i));
    if (date.getUTCDay() % 6 === 0) continue;
    const noise = (step: number) => ((i * i * step) % 97) / 97 - 0.5;
    const open = close + noise(7) * 0.6;
    close = open + Math.sin(i / 23) * 0.32 + noise(13) * 2.1;
    rows.push({
      day: date.toISOString().slice(0, 10),
      open: Number(open.toFixed(2)),
      high: Number((Math.max(open, close) + Math.abs(noise(29)) * 1.4).toFixed(2)),
      low: Number((Math.min(open, close) - Math.abs(noise(31)) * 1.4).toFixed(2)),
      close: Number(close.toFixed(2)),
      volume: Math.round(90_000 + Math.abs(close - open) * 60_000 + Math.abs(noise(5)) * 80_000),
    });
  }
  return rows;
}

const prices = pricesOf(780);
const last = prices.length - 1;
/** How many days each button shows, counted back from the latest. */
const spans = { "1 month": 21, "6 months": 130, "1 year": 260, "3 years": prices.length };
type Span = keyof typeof spans;

export default function CandlestickChartZoom() {
  const [span, setSpan] = useState<Span>("3 years");
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <ToggleGroup
        aria-label="Shown period"
        className="flex-wrap self-start"
        value={[span]}
        onValueChange={([next]) => {
          if (next) setSpan(next as Span);
        }}
      >
        {Object.keys(spans).map((name) => (
          <Toggle key={name} value={name}>
            {name}
          </Toggle>
        ))}
      </ToggleGroup>
      <CandlestickChart
        data={prices}
        index="day"
        volumeKey="volume"
        averages={[{ size: 50, label: "50-day average" }]}
        range={[last - spans[span] + 1, last]}
        label={`Price of a share, last ${span}`}
        format={{ style: "currency", currency: "USD" }}
        locale="en-US"
      />
    </div>
  );
}
