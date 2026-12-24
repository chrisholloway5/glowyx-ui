"use client";

import { LiveChart, useInterval, useLiveRows } from "glowyx-ui";
import { useRef } from "react";

const start = Date.UTC(2026, 11, 9, 14);
const price = (time: number) => ({
  time,
  price:
    184 + 0.9 * Math.sin(time / 4300) + 0.3 * Math.sin(time / 730) + 0.08 * Math.sin(time / 90),
});
const before = Array.from({ length: 800 }, (_, i) => price(start - (799 - i) * 20));

export default function LiveChartBurst() {
  const { rows, push } = useLiveRows({ initialRows: before, maxRows: 1000, every: 250 });
  const time = useRef(start);

  // Fifty trades a second, one message each. The chart is drawn four times.
  useInterval(() => {
    for (let i = 0; i < 5; i++) {
      time.current += 20;
      push(price(time.current));
    }
  }, 100);

  return (
    <LiveChart
      data={rows}
      index="time"
      series={[{ key: "price", label: "Price" }]}
      window={15_000}
      smooth={false}
      baseline="data"
      area
      format={{ style: "currency", currency: "USD" }}
      label="Trades"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
