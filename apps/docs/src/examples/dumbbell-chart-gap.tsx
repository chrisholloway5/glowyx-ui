import { DumbbellChart } from "glowyx-ui";

const jobs = [
  { job: "Teaching", women: 46, men: 48 },
  { job: "Law", women: 88, men: 109 },
  { job: "Nursing", women: 58, men: 61 },
  { job: "Engineering", women: 79, men: 86 },
  { job: "Finance", women: 81, men: 112 },
  { job: "Design", women: 63, men: 62 },
];

export default function DumbbellChartGap() {
  return (
    <DumbbellChart
      data={jobs}
      index="job"
      series={[
        { key: "women", label: "Women" },
        { key: "men", label: "Men" },
      ]}
      sort="gap"
      labels="gap"
      changeLabel="Gap"
      format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
      label="Yearly pay in thousands, by job"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
