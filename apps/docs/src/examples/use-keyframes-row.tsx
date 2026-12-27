"use client";

import { Button, useAnnounce, useKeyframes } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

const start = [
  { name: "Oat milk", price: 210 },
  { name: "Rye bread", price: 340 },
  { name: "Blackcurrants", price: 295 },
  { name: "Goat's cheese", price: 480 },
];

const flash = [
  { backgroundColor: "color-mix(in oklab, var(--primary) 30%, transparent)" },
  { backgroundColor: "transparent" },
];

const euros = (cents: number) => `€${(cents / 100).toFixed(2)}`;

function Row({ name, price }: { name: string; price: number }) {
  const row = useRef<HTMLLIElement>(null);
  const { play } = useKeyframes(row, { duration: 1200 });
  const last = useRef(price);

  useEffect(() => {
    if (last.current === price) return;
    last.current = price;
    void play(flash);
  }, [price, play]);

  return (
    <li ref={row} className="flex justify-between px-4 py-2.5 text-sm">
      <span>{name}</span>
      <span className="tabular-nums">{euros(price)}</span>
    </li>
  );
}

export default function UseKeyframesRow() {
  const [prices, setPrices] = useState(start);
  const next = useRef(0);
  const { announce, region } = useAnnounce();

  function change() {
    const at = next.current;
    next.current = (at + 1) % prices.length;
    const item = prices[at];
    if (!item) return;
    const price = item.price + 15;
    setPrices(prices.map((one) => (one === item ? { ...one, price } : one)));
    announce(`${item.name} is ${euros(price)} now`);
  }

  return (
    <div className="relative flex w-full max-w-xs flex-col items-start gap-4">
      <ul className="w-full divide-y divide-border overflow-hidden rounded-lg border border-border bg-card text-card-foreground">
        {prices.map((item) => (
          <Row key={item.name} {...item} />
        ))}
      </ul>
      <Button variant="outline" onClick={change}>
        Change a price
      </Button>
      {region}
    </div>
  );
}
