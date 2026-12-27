"use client";

import { Button, useChangeEffect } from "glowyx-ui";
import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";
import { useState } from "react";

const euros = new Intl.NumberFormat("en", { style: "currency", currency: "EUR" });

/** Knows only its value, wherever that comes from. Nothing moves when it first appears. */
function Price({ name, value }: { name: string; value: number }) {
  const [move, setMove] = useState(0);

  useChangeEffect(
    ([before]) => {
      setMove(value - before);
      const timer = setTimeout(() => setMove(0), 1500);
      return () => clearTimeout(timer);
    },
    [value],
  );

  const Icon = move > 0 ? ArrowUpIcon : ArrowDownIcon;
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
      {name}
      <span
        className={`flex items-center gap-1 rounded px-1 tabular-nums ${move === 0 ? "" : "bg-accent font-medium"}`}
      >
        {move !== 0 && <Icon className="size-4" aria-label={move > 0 ? "Up to" : "Down to"} />}
        {/* The browser may write a price in another way than the server. */}
        <span suppressHydrationWarning>{euros.format(value)}</span>
      </span>
    </div>
  );
}

export default function UseChangeEffectBasic() {
  // Stands for prices that a server sends.
  const [prices, setPrices] = useState({ Copper: 84.2, Nickel: 151.6, Zinc: 27.4 });
  const change = () => {
    const names = Object.keys(prices) as (keyof typeof prices)[];
    const name = names[Math.floor(Math.random() * names.length)] ?? "Copper";
    const by = (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 2);
    setPrices({ ...prices, [name]: prices[name] + by });
  };

  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <div className="divide-y divide-border rounded-md border border-border">
        {Object.entries(prices).map(([name, value]) => (
          <Price key={name} name={name} value={value} />
        ))}
      </div>
      <Button variant="outline" className="self-start" onClick={change}>
        Next price
      </Button>
    </div>
  );
}
