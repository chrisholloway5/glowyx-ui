import { WaffleChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/waffle-chart.ts";

const trips = [
  { way: "Bicycle", trips: 34 },
  { way: "Train", trips: 21 },
  { way: "On foot", trips: 9 },
];

const drop = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 1.5s8 8.5 8 14a8 8 0 0 1-16 0c0-5.5 8-14 8-14Z" />
  </svg>
);

export default function WaffleChartVariant({
  mark,
  direction,
  legend,
  size,
  state,
}: CombinationOf<typeof item>) {
  return (
    <WaffleChart
      data={state === "empty" ? [] : trips}
      index="way"
      series={{ key: "trips", label: "Trips" }}
      total={state === "over" ? 50 : 100}
      value={state === "selected" ? "Train" : undefined}
      mark={mark === "icon" ? drop : mark}
      direction={direction}
      legend={legend}
      size={size}
      label="Trips to work"
      locale="en-US"
      className={legend === "none" ? undefined : "w-96 max-w-[80vw]"}
    />
  );
}
