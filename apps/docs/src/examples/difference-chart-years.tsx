import { DifferenceChart } from "glowyx-ui";

const weeks = [
  { week: "W1", now: 3120, before: 2840 },
  { week: "W2", now: 3340, before: 3010 },
  { week: "W3", now: 3190, before: 3260 },
  { week: "W4", now: 2980, before: 3390 },
  { week: "W5", now: 3280, before: 3350 },
  { week: "W6", now: 3720, before: 3180 },
  { week: "W7", now: 3910, before: 3240 },
  { week: "W8", now: 3860, before: 3420 },
];

export default function DifferenceChartYears() {
  return (
    <DifferenceChart
      data={weeks}
      index="week"
      first={{ key: "now", label: "This year" }}
      second={{ key: "before", label: "Last year" }}
      tone="series"
      aboveLabel="More"
      belowLabel="Fewer"
      equalLabel="As many"
      curve="smooth"
      label="Bookings by week, this year and last"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
