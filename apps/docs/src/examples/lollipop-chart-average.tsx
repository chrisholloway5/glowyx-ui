import { LollipopChart } from "glowyx-ui";

const teams = [
  { team: "Billing", hours: 9.5 },
  { team: "Returns", hours: 7.1 },
  { team: "Shipping", hours: 5.8 },
  { team: "Accounts", hours: 4.6 },
  { team: "Orders", hours: 3.2 },
  { team: "Products", hours: 2.3 },
];

export default function LollipopChartAverage() {
  return (
    <LollipopChart
      data={teams}
      index="team"
      valueKey="hours"
      valueLabel="First reply"
      from={5.4}
      fromLabel="Average"
      differenceLabel="From the average"
      colorBy="sign"
      format={{ style: "unit", unit: "hour" }}
      label="Hours to the first reply, by team"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
