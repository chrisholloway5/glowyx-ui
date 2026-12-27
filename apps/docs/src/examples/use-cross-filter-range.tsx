"use client";

import { Slider, SliderLabel, SliderValue, useCrossFilter } from "glowyx-ui";

const orders = [45, 130, 210, 260, 340, 480, 95, 150, 220, 310].map((price, at) => ({
  price,
  city: ["Lisbon", "Porto", "Faro"][at % 3] ?? "",
}));
type Order = (typeof orders)[number];

const dimensions = {
  price: { value: (row: Order) => row.price },
  city: { value: (row: Order) => row.city },
};
const top = 500;
const steps = [0, 100, 200, 300, 400];

export default function UseCrossFilterRange() {
  const { rowsFor, filters, setFilter, count, total } = useCrossFilter(orders, dimensions);
  const { price } = filters;
  const { from = 0, to = top } = price && !("in" in price) ? price : {};

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div aria-hidden="true" className="flex h-24 items-end gap-1">
        {steps.map((step) => {
          // Without the filter of its own, so every bar stays while the range is dragged.
          const many = rowsFor("price").filter(
            (row) => row.price >= step && row.price < step + 100,
          ).length;
          return (
            <div
              key={step}
              data-inside={(step < to && step + 100 > from) || undefined}
              className="flex-1 rounded-t-sm bg-muted data-inside:bg-primary forced-colors:border forced-colors:data-inside:bg-[CanvasText]"
              style={{ height: `${many * 25}%` }}
            />
          );
        })}
      </div>
      <Slider
        value={[from, to]}
        max={top}
        step={10}
        thumbLabels={["Lowest price", "Highest price"]}
        onValueChange={(next) => {
          const [low = 0, high = top] = Array.isArray(next) ? next : [];
          setFilter("price", low === 0 && high === top ? null : { from: low, to: high });
        }}
      >
        <SliderLabel>Price</SliderLabel>
        <SliderValue />
      </Slider>
      <ul className="flex flex-col gap-1 text-sm">
        {["Lisbon", "Porto", "Faro"].map((city) => (
          <li key={city} className="flex justify-between gap-2">
            {city}
            <span className="text-muted-foreground tabular-nums">
              {rowsFor("city").filter((row) => row.city === city).length}
            </span>
          </li>
        ))}
      </ul>
      <p role="status" className="text-muted-foreground text-sm">
        {count} of {total} orders
      </p>
    </div>
  );
}
