"use client";

import { TraceChart, TraceChartToolbar } from "glowyx-ui";

const spans = [
  { id: "run", name: "Plan a trip to Lisbon", start: 0, end: 41_800, group: "agent" },
  {
    id: "1",
    parentId: "run",
    name: "Read the request",
    start: 100,
    end: 3200,
    group: "model",
    tokens: 1840,
    cost: 0.0092,
  },
  { id: "2", parentId: "run", name: "find_flights", start: 3300, end: 7900, group: "tool" },
  {
    id: "3",
    parentId: "run",
    name: "find_hotels",
    start: 3300,
    end: 9300,
    group: "tool",
    status: "error" as const,
    note: "The hotel search didn't answer.",
  },
  {
    id: "4",
    parentId: "run",
    name: "Decide what to do about hotels",
    start: 9400,
    end: 12_100,
    group: "model",
    tokens: 3120,
    cost: 0.0138,
  },
  { id: "5", parentId: "run", name: "find_hotels", start: 12_200, end: 15_800, group: "tool" },
  {
    id: "sub",
    parentId: "run",
    name: "Look for restaurants",
    start: 15_900,
    end: 33_200,
    group: "agent",
  },
  {
    id: "6",
    parentId: "sub",
    name: "Choose where to look",
    start: 16_000,
    end: 18_700,
    group: "model",
    tokens: 2260,
    cost: 0.0101,
  },
  { id: "7", parentId: "sub", name: "search_web", start: 18_800, end: 21_000, group: "tool" },
  {
    id: "8",
    parentId: "sub",
    name: "read_page",
    start: 21_100,
    end: 24_600,
    group: "tool",
    status: "error" as const,
    note: "The page asks for a login.",
  },
  {
    id: "9",
    parentId: "sub",
    name: "Sum up five places",
    start: 24_700,
    end: 33_100,
    group: "model",
    tokens: 12_840,
    cost: 0.0486,
  },
  {
    id: "10",
    parentId: "run",
    name: "Write the plan",
    start: 33_300,
    end: 41_700,
    group: "model",
    tokens: 9410,
    cost: 0.0512,
  },
];

export default function TraceChartAgentRun() {
  return (
    <TraceChart
      spans={spans}
      columns={["duration", "tokens", "cost"]}
      locale="en-US"
      label="An agent plans a trip"
      className="w-full max-w-4xl"
    >
      <TraceChartToolbar />
    </TraceChart>
  );
}
