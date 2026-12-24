import { RangeBarChart } from "glowyx-ui";

const carriers = [
  { service: "Express", from: 1, to: 2 },
  { service: "Same day", from: 1, to: 1 },
  { service: "Standard", from: 2, to: 5 },
  { service: "Freight", from: 4, to: 11 },
  { service: "Pick-up point", from: 2, to: 4 },
  { service: "Overseas", from: null, to: null },
];

export default function RangeBarChartLine() {
  return (
    <RangeBarChart
      data={carriers}
      index="service"
      lowKey="from"
      highKey="to"
      shape="line"
      sort="span"
      baseline="zero"
      rangeLabel="Delivery"
      noValueLabel="No service yet"
      label="Days until delivery, by service"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
