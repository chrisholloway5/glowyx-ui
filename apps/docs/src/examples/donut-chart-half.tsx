import { DonutChart } from "glowyx-ui";

const seats = [
  { kind: "Members", seats: 34 },
  { kind: "Guests", seats: 9 },
  { kind: "Free", seats: 7 },
];

export default function DonutChartHalf() {
  return (
    <DonutChart
      data={seats}
      index="kind"
      series={{ key: "seats", label: "Seats" }}
      label="Seats in your plan"
      totalLabel="Seats"
      colors={["var(--chart-1)", "var(--chart-4)", "var(--muted-foreground)"]}
      shape="half"
      size="lg"
      corner="round"
      legend="bottom"
      locale="en-US"
      className="w-full max-w-xs"
    />
  );
}
