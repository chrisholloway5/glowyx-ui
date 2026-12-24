import { DifferenceChart } from "glowyx-ui";

const days = [
  { day: "2026-06-01", balance: 640 },
  { day: "2026-06-04", balance: 310 },
  { day: "2026-06-08", balance: 120 },
  { day: "2026-06-11", balance: -85 },
  { day: "2026-06-15", balance: -240 },
  { day: "2026-06-18", balance: -130 },
  { day: "2026-06-22", balance: 90 },
  { day: "2026-06-26", balance: 1480 },
  { day: "2026-06-30", balance: 1120 },
];

export default function DifferenceChartFixed() {
  return (
    <DifferenceChart
      data={days}
      index="day"
      indexScale="time"
      first={{ key: "balance", label: "Balance" }}
      second={{ value: 0, label: "Nothing left" }}
      aboveLabel="In credit"
      belowLabel="Overdrawn"
      curve="step"
      label="Account balance in June"
      format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
