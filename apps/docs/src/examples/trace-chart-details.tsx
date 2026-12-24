"use client";

import { ChartZoom, TraceChart, TraceChartDetails, TraceChartToolbar } from "glowyx-ui";

const spans = [
  {
    id: "search",
    name: "GET /search",
    start: 0,
    end: 322,
    group: "web",
    attributes: { "http.status": 200, "http.query": "waterproof jacket" },
  },
  { id: "words", parentId: "search", name: "Read the words", start: 8, end: 31, group: "search" },
  {
    id: "index",
    parentId: "search",
    name: "Ask the index",
    start: 34,
    end: 204,
    group: "search",
    attributes: { shards: 4, hits: 1318, "took.slowest.shard": "3" },
  },
  {
    id: "shard-3",
    parentId: "index",
    name: "Shard 3",
    start: 40,
    end: 198,
    group: "search",
    note: "The cache was cold, so all pages came from disk.",
    attributes: { pages: 412, cache: "miss" },
  },
  {
    id: "prices",
    parentId: "search",
    name: "Prices",
    start: 208,
    end: 296,
    group: "database",
    status: "error" as const,
    note: "Timed out after 80 ms. Old prices were shown.",
    attributes: { statement: "SELECT price FROM offers WHERE product = ANY($1)", rows: 0 },
  },
  { id: "page", parentId: "search", name: "Write the page", start: 298, end: 318, group: "web" },
];

const groups = [
  { value: "web", label: "Web" },
  { value: "search", label: "Search" },
  { value: "database", label: "Database" },
];

export default function TraceChartWithDetails() {
  return (
    <TraceChart
      spans={spans}
      groups={groups}
      defaultValue="prices"
      label="One search"
      className="w-full max-w-4xl"
    >
      <TraceChartToolbar />
      <ChartZoom />
      <TraceChartDetails />
    </TraceChart>
  );
}
