import { TimelineChart } from "glowyx-ui";

const shifts = [
  { desk: "Front desk", who: "Amara", from: "2026-03-14T07:00", to: "2026-03-14T15:00" },
  { desk: "Front desk", who: "Jonas", from: "2026-03-14T11:00", to: "2026-03-14T19:00" },
  { desk: "Front desk", who: "Mei", from: "2026-03-14T15:00", to: "2026-03-14T23:00" },
  { desk: "Workshop", who: "Tomás", from: "2026-03-14T08:00", to: "2026-03-14T16:30" },
  { desk: "Workshop", who: "Ilse", from: "2026-03-14T12:00", to: "2026-03-14T20:00" },
  { desk: "Deliveries", who: "Farid", from: "2026-03-14T06:00", to: "2026-03-14T12:00" },
  { desk: "Deliveries", who: "Ruth", from: "2026-03-14T13:00", to: "2026-03-14T18:00" },
];

export default function TimelineChartShifts() {
  return (
    <TimelineChart
      data={shifts}
      laneKey="desk"
      startKey="from"
      endKey="to"
      nameKey="who"
      idKey="who"
      events={[{ lane: "Deliveries", at: "2026-03-14T12:30", label: "Van from the depot" }]}
      defaultValue="Ilse"
      indexLabel="Place"
      label="Who works where on Saturday"
      locale="en-US"
      className="w-full max-w-2xl"
    />
  );
}
