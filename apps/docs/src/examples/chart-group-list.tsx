"use client";

import { AreaChart, ChartGroup, useChartGroup } from "glowyx-ui";

const stops = [
  { stop: "Harbour", height: 4, minutes: 0 },
  { stop: "Old Mill", height: 62, minutes: 24 },
  { stop: "Chapel", height: 148, minutes: 61 },
  { stop: "Ridge Hut", height: 236, minutes: 118 },
  { stop: "Lookout", height: 311, minutes: 156 },
  { stop: "Pine Lake", height: 180, minutes: 203 },
  { stop: "Village", height: 35, minutes: 262 },
];

function Stops() {
  const { index, setIndex } = useChartGroup();
  return (
    <ol className="flex flex-col text-sm" onPointerLeave={() => setIndex(null)}>
      {stops.map(({ stop, height }) => (
        <li
          key={stop}
          data-current={stop === index ? "" : undefined}
          className="flex justify-between gap-4 rounded-md border-transparent border-s-2 px-2.5 py-1 data-current:border-primary data-current:bg-muted"
          onPointerEnter={() => setIndex(stop)}
        >
          <span>{stop}</span>
          <span className="text-muted-foreground tabular-nums">{height} m</span>
        </li>
      ))}
    </ol>
  );
}

export default function ChartGroupList() {
  return (
    <ChartGroup className="@container w-full max-w-2xl">
      <div className="grid items-center gap-6 @lg:grid-cols-[minmax(0,1fr)_12rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <AreaChart
            data={stops}
            index="stop"
            series={[{ key: "height", label: "Height" }]}
            format={{ style: "unit", unit: "meter" }}
            size="sm"
            label="Height of the walk"
            showLabel
            locale="en-US"
          />
          <AreaChart
            data={stops}
            index="stop"
            series={[{ key: "minutes", label: "Time", color: "var(--chart-3)" }]}
            format={{ style: "unit", unit: "minute" }}
            size="sm"
            label="Walking time"
            showLabel
            locale="en-US"
          />
        </div>
        <Stops />
      </div>
    </ChartGroup>
  );
}
