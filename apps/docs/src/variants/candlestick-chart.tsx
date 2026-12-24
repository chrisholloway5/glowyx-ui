import { CandlestickChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type candlestickChart from "../content/items/candlestick-chart.ts";

const prices = [
  { day: "2026-02-02", open: 24, high: 27, low: 23, close: 26, volume: 310 },
  { day: "2026-02-03", open: 26, high: 29, low: 25, close: 28, volume: 420 },
  { day: "2026-02-04", open: 28, high: 28.5, low: 24, close: 25, volume: 510 },
  { day: "2026-02-05", open: 25, high: 26, low: 22, close: 23, volume: 380 },
  { day: "2026-02-06", open: 23, high: 27, low: 22.5, close: 26.5, volume: 460 },
  { day: "2026-02-09", open: 26.5, high: 30, low: 26, close: 29.5, volume: 620 },
  { day: "2026-02-10", open: 29.5, high: 31, low: 28, close: 28.5, volume: 350 },
  { day: "2026-02-11", open: 28.5, high: 32, low: 28, close: 31.5, volume: 540 },
];

export default function CandlestickChartVariant({
  type,
  volume,
  averages,
  size,
}: CombinationOf<typeof candlestickChart>) {
  return (
    <CandlestickChart
      data={prices}
      index="day"
      type={type}
      volumeKey={volume === "with" ? "volume" : undefined}
      averages={averages === "with" ? [{ size: 3, label: "3-day average" }] : []}
      size={size}
      label="Price of a crate of apples"
      format={{ style: "currency", currency: "USD" }}
      locale="en-US"
      className="w-72"
    />
  );
}
