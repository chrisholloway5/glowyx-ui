import { TimelineChart } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type timelineChart from "../content/items/timeline-chart.ts";

const log = [
  { id: "a", room: "Studio", what: "booked", from: "2026-03-10T08:00", to: "2026-03-10T11:00" },
  { id: "b", room: "Studio", what: "booked", from: "2026-03-10T10:00", to: "2026-03-10T13:00" },
  { id: "c", room: "Studio", what: "cleaning", from: "2026-03-10T13:00", to: "2026-03-10T15:00" },
  { id: "d", room: "Hall", what: "cleaning", from: "2026-03-10T08:00", to: "2026-03-10T10:00" },
  { id: "e", room: "Hall", what: "booked", from: "2026-03-10T10:00", to: null },
];

export default function TimelineChartVariant({
  laneHeight,
  labels,
  overlap,
  state,
}: CombinationOf<typeof timelineChart>) {
  return (
    <TimelineChart
      data={log}
      laneKey="room"
      startKey="from"
      endKey="to"
      stateKey="what"
      states={[
        { value: "booked", label: "Booked" },
        { value: "cleaning", label: "Cleaning" },
      ]}
      idKey="id"
      laneHeight={laneHeight}
      labels={labels}
      overlap={overlap}
      defaultValue={state === "selected" ? "c" : undefined}
      now={state === "ongoing" ? "2026-03-10T16:00" : false}
      label="Rooms today"
      locale="en-US"
      className="w-72"
    />
  );
}
