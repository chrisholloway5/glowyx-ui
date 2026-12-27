"use client";

import { LiveValue, Marquee, useInterval } from "glowyx-ui";
import { useState } from "react";

const rates = [
  { pair: "EUR/USD", rate: 1.0842 },
  { pair: "EUR/GBP", rate: 0.8431 },
  { pair: "EUR/CHF", rate: 0.9367 },
  { pair: "EUR/SEK", rate: 11.482 },
  { pair: "EUR/PLN", rate: 4.2615 },
];
const digits = { minimumFractionDigits: 4, maximumFractionDigits: 4 };

export default function LiveValueTicker() {
  const [turn, setTurn] = useState(0);

  useInterval(() => setTurn(turn + 1), 1200, { whenHidden: "pause" });

  return (
    <Marquee role="group" aria-label="Exchange rates" className="w-full">
      {rates.map(({ pair, rate }, i) => (
        <span key={pair} className="me-8 inline-flex items-baseline gap-2 text-sm">
          <span className="text-muted-foreground">{pair}</span>
          <LiveValue
            size="sm"
            mark="arrow"
            value={rate * (1 + Math.sin(Math.floor((turn + i) / 5) * 2.3 + i) / 900)}
            format={digits}
            locale="en-IE"
          />
        </span>
      ))}
    </Marquee>
  );
}
