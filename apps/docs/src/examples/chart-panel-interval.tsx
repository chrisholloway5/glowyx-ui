"use client";

import {
  BarChart,
  ChartPanel,
  ChartPanelActions,
  ChartPanelContent,
  ChartPanelDescription,
  ChartPanelHeader,
  type ChartPanelStatus,
  ChartPanelTitle,
  SegmentedControl,
  SegmentedControlItem,
} from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

/** Trips on hired bikes, for twelve weeks from a Monday on. */
const days = Array.from({ length: 84 }, (_, i) => ({
  day: new Date(Date.UTC(2026, 2, 30 + i)).toISOString().slice(0, 10),
  trips: Math.round(320 + i * 2.4 + (i % 7 > 4 ? 190 : 0) + 45 * Math.sin(i * 1.7)),
}));

type Interval = "day" | "week" | "month";

/** The same rows, summed up by the day, the week or the month they are in. */
function tripsBy(interval: Interval) {
  const sums = new Map<string, number>();
  days.forEach(({ day, trips }, i) => {
    const start = { day, week: days[i - (i % 7)]?.day ?? day, month: `${day.slice(0, 7)}-01` };
    sums.set(start[interval], (sums.get(start[interval]) ?? 0) + trips);
  });
  return Array.from(sums, ([day, trips]) => ({ day, trips }));
}

export default function ChartPanelInterval() {
  const [interval, setInterval] = useState<Interval>("week");
  const [rows, setRows] = useState(() => tripsBy("week"));
  const [status, setStatus] = useState<ChartPanelStatus>("ready");
  const request = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(request.current), []);

  function choose(next: Interval) {
    setInterval(next);
    setStatus("refreshing");
    // Stands in for your request. The old bars stay until it has an answer.
    clearTimeout(request.current);
    request.current = setTimeout(() => {
      setRows(tripsBy(next));
      setStatus("ready");
    }, 900);
  }

  return (
    <ChartPanel status={status} className="w-full max-w-xl">
      <ChartPanelHeader>
        <ChartPanelTitle>Bike trips</ChartPanelTitle>
        <ChartPanelDescription>30 March to 21 June 2026</ChartPanelDescription>
        <ChartPanelActions>
          <SegmentedControl
            aria-label="Summed by"
            size="sm"
            value={interval}
            onValueChange={choose}
          >
            <SegmentedControlItem value="day">Day</SegmentedControlItem>
            <SegmentedControlItem value="week">Week</SegmentedControlItem>
            <SegmentedControlItem value="month">Month</SegmentedControlItem>
          </SegmentedControl>
        </ChartPanelActions>
      </ChartPanelHeader>
      <ChartPanelContent skeleton="bar">
        <BarChart
          data={rows}
          index="day"
          indexScale="time"
          series={[{ key: "trips", label: "Trips" }]}
          label="Bike trips"
          locale="en-US"
        />
      </ChartPanelContent>
    </ChartPanel>
  );
}
