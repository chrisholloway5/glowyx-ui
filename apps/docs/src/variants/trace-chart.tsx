import { TraceChart, type TraceSpan } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type traceChart from "../content/items/trace-chart.ts";

const spans: TraceSpan[] = [
  { id: "run", name: "Answer", start: 0, end: 8400, group: "agent" },
  {
    id: "plan",
    parentId: "run",
    name: "Plan",
    start: 0,
    end: 2100,
    group: "model",
    tokens: 1840,
    cost: 0.0092,
  },
  { id: "find", parentId: "run", name: "search_docs", start: 2100, end: 4300, group: "tool" },
  { id: "read", parentId: "run", name: "read_file", start: 2100, end: 3000, group: "tool" },
  {
    id: "write",
    parentId: "run",
    name: "Write",
    start: 4300,
    end: 8400,
    group: "model",
    tokens: 6120,
    cost: 0.0418,
  },
];

const spansOf: Partial<Record<string, TraceSpan[]>> = {
  empty: [],
  error: spans.map((span) => (span.id === "find" ? { ...span, status: "error" } : span)),
  running: spans.map((span) =>
    span.id === "run" || span.id === "write" ? { ...span, end: null } : span,
  ),
};

export default function TraceChartVariant({
  size,
  critical,
  columns,
  state,
}: CombinationOf<typeof traceChart>) {
  return (
    <TraceChart
      spans={spansOf[state] ?? spans}
      now={7000}
      size={size}
      critical={critical === "with"}
      columns={
        columns === "none"
          ? []
          : columns === "duration"
            ? ["duration"]
            : ["duration", "tokens", "cost"]
      }
      defaultExpanded={state === "collapsed" ? [] : "all"}
      defaultValue={state === "selected" ? "write" : null}
      nameWidth={150}
      label="An answer"
      locale="en-US"
      className="w-120 max-w-full"
    />
  );
}
