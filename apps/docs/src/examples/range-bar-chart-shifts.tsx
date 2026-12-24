import { RangeBarChart } from "glowyx-ui";

const shifts = [
  { nurse: "Amara", start: "2026-12-07T06:00", end: "2026-12-07T14:30" },
  { nurse: "Jonas", start: "2026-12-07T09:00", end: "2026-12-07T17:00" },
  { nurse: "Priya", start: "2026-12-07T14:00", end: "2026-12-07T22:30" },
  { nurse: "Tomasz", start: "2026-12-07T22:00", end: "2026-12-08T06:30" },
];

export default function RangeBarChartShifts() {
  return (
    <RangeBarChart
      data={shifts}
      index="nurse"
      lowKey="start"
      highKey="end"
      valueScale="time"
      rangeLabel="Shift"
      lowLabel="Start"
      highLabel="End"
      spanLabel="Length"
      label="Shifts on ward 4, 7 December"
      shape="capsule"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
