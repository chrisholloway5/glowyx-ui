import { ChartZoom, TraceChart, TraceChartDetails, TraceChartToolbar } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const request = [
  { id: "get", name: "GET /orders", start: 0, end: 240, group: "web" },
  { id: "auth", parentId: "get", name: "Check session", start: 10, end: 40, group: "auth" },
  { id: "list", parentId: "get", name: "List orders", start: 50, end: 240, group: "orders" },
];

const many = Array.from({ length: 5000 }, (_, i) => ({
  id: `${i}`,
  parentId: i % 50 ? `${i - (i % 50)}` : null,
  name: `Step ${i}`,
  start: i,
  end: i + 40,
}));

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ display: "grid", gap: 40, padding: 16 }}>
    <TraceChart spans={request} columns={["duration", "group"]} label="One request" locale="en-US">
      <TraceChartToolbar />
      <ChartZoom />
      <TraceChartDetails />
    </TraceChart>
    <TraceChart spans={many} maxHeight="20rem" label="Many steps" locale="en-US" />
  </main>,
);
