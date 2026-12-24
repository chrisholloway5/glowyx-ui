import { cohortSeries, LineChart } from "glowyx-ui";

const customers = [
  { label: "January", size: 1204, values: [1204, 698, 566, 494, 457, 433, 421] },
  { label: "February", size: 986, values: [986, 552, 453, 404, 375, 355] },
  { label: "March", size: 1312, values: [1312, 800, 682, 604, 551] },
  { label: "April", size: 1447, values: [1447, 912, 767, 680] },
  { label: "May", size: 1098, values: [1098, 725, 615] },
];

export default function CohortChartCurves() {
  return (
    <LineChart
      {...cohortSeries(customers, { newest: 2, averageLabel: "All cohorts" })}
      label="Customers still active, by months since they joined"
      indexLabel="Months since joining"
      format={{ style: "percent" }}
      locale="en-US"
      className="mx-auto w-full max-w-2xl"
    />
  );
}
