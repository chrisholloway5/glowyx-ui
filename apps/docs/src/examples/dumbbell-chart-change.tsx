import { DumbbellChart } from "glowyx-ui";

const pages = [
  { page: "Home", before: 3.1, after: 1.4 },
  { page: "Pricing", before: 2.6, after: 1.2 },
  { page: "Search", before: 1.9, after: 2.4 },
  { page: "Checkout", before: 4.2, after: 1.8 },
  { page: "Account", before: 1.6, after: 1.5 },
];

export default function DumbbellChartChange() {
  return (
    <DumbbellChart
      data={pages}
      index="page"
      series={[
        { key: "before", label: "Before" },
        { key: "after", label: "After" },
      ]}
      direction
      goodWhen="down"
      labels="values"
      format={{ style: "unit", unit: "second", unitDisplay: "narrow" }}
      label="Load time before and after the new cache"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
