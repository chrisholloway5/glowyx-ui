import { TimelineChart } from "glowyx-ui";

const orders = [
  { bay: "Bay 1", order: "Order 311", from: "2026-03-10T08:10", to: "2026-03-10T09:30" },
  { bay: "Bay 1", order: "Order 318", from: "2026-03-10T10:05", to: null },
  { bay: "Bay 2", order: "Order 306", from: "2026-03-10T07:30", to: "2026-03-10T10:45" },
  { bay: "Bay 2", order: "Order 322", from: "2026-03-10T11:15", to: null },
  { bay: "Bay 3", order: "Order 309", from: "2026-03-10T07:50", to: null },
];

export default function TimelineChartOngoing() {
  return (
    <TimelineChart
      data={orders}
      laneKey="bay"
      startKey="from"
      endKey="to"
      nameKey="order"
      now="2026-03-10T12:20"
      range={["2026-03-10T07:00", "2026-03-10T14:00"]}
      laneHeight="lg"
      indexLabel="Bay"
      label="Orders being loaded"
      locale="en-US"
      className="w-full max-w-2xl"
    />
  );
}
