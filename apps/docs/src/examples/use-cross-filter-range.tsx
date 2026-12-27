"use client";

import { Button, useCrossFilter } from "glowyx-ui";

interface Order {
  id: number;
  city: string;
  price: number;
}

const orders: Order[] = [
  { id: 1, city: "Lisbon", price: 45 },
  { id: 2, city: "Lisbon", price: 130 },
  { id: 3, city: "Porto", price: 210 },
  { id: 4, city: "Porto", price: 260 },
  { id: 5, city: "Faro", price: 340 },
  { id: 6, city: "Faro", price: 480 },
  { id: 7, city: "Braga", price: 95 },
];

const dimensions = {
  price: { value: (row: Order) => row.price },
  city: { value: (row: Order) => row.city },
};

const top = 500;
const step = 100;

export default function UseCrossFilterRange() {
  const { rows, rowsFor, filters, setFilter, clear, count, total } = useCrossFilter(
    orders,
    dimensions,
  );

  const price = filters.price;
  const range: { from?: number; to?: number } =
    typeof price === "object" && price !== null && !("in" in price) ? price : {};
  const from = range.from ?? 0;
  const to = range.to ?? top;

  // The histogram leaves its own range out, so every bar stays and the brush has something to show.
  const bars = rowsFor("price");
  const buckets = Array.from({ length: top / step }, (_, index) => index * step).map((start) => ({
    start,
    count: bars.filter((row) => row.price >= start && row.price < start + step).length,
  }));
  const most = Math.max(1, ...buckets.map((bucket) => bucket.count));

  const cities = new Map<string, number>();
  for (const row of rows) cities.set(row.city, (cities.get(row.city) ?? 0) + 1);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="status" aria-live="polite" className="text-muted-foreground text-sm">
          {count} of {total} rows
        </p>
        <Button variant="outline" size="sm" onClick={clear} disabled={count === total}>
          Clear filters
        </Button>
      </div>

      <div className="rounded-lg border border-border bg-card p-4 text-card-foreground">
        <h3 className="text-sm font-medium">Price</h3>
        <div className="mt-3 flex h-24 items-end gap-1" aria-hidden="true">
          {buckets.map(({ start, count: many }) => {
            const inside = start + step > from && start < to;
            return (
              <div key={start} className="flex flex-1 flex-col items-center gap-1">
                <div
                  className={`w-full rounded-t-sm ${inside ? "bg-primary" : "bg-muted"}`}
                  style={{ height: `${Math.max(4, Math.round((many / most) * 80))}px` }}
                />
                <span className="text-muted-foreground text-xs">{start}</span>
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex flex-col gap-2">
          <label className="flex items-center gap-3 text-sm">
            From
            <input
              type="range"
              min={0}
              max={top}
              step={step}
              value={from}
              onChange={(event) =>
                setFilter("price", { from: Number(event.target.value), to })
              }
            />
          </label>
          <label className="flex items-center gap-3 text-sm">
            To
            <input
              type="range"
              min={0}
              max={top}
              step={step}
              value={to}
              onChange={(event) =>
                setFilter("price", { from, to: Number(event.target.value) })
              }
            />
          </label>
        </div>
      </div>

      <ul className="flex flex-col gap-1 text-sm">
        {Array.from(cities.entries()).map(([city, many]) => (
          <li key={city} className="flex justify-between gap-2">
            <span>{city}</span>
            <span className="text-muted-foreground">{many}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
