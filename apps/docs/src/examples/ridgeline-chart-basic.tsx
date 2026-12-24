import { RidgelineChart } from "glowyx-ui";

const months = [
  { month: "January", middle: 1, spread: 2.1 },
  { month: "February", middle: 2.4, spread: 2.2 },
  { month: "March", middle: 6.1, spread: 2 },
  { month: "April", middle: 10.4, spread: 2 },
  { month: "May", middle: 14.8, spread: 1.8 },
  { month: "June", middle: 18.3, spread: 1.6 },
  { month: "July", middle: 20.4, spread: 1.5 },
  { month: "August", middle: 20, spread: 1.4 },
  { month: "September", middle: 16.1, spread: 1.5 },
  { month: "October", middle: 11, spread: 1.7 },
  { month: "November", middle: 5.6, spread: 1.9 },
  { month: "December", middle: 2.1, spread: 2.2 },
];

/** Invented days: most of them near the middle of their month. */
const days = months.flatMap(({ month, middle, spread }) =>
  Array.from({ length: 60 }, (_, i) => {
    const part = (i + 0.5) / 60;
    return {
      month,
      degrees: Math.round((middle + spread * Math.log(part / (1 - part))) * 10) / 10,
    };
  }),
);

export default function RidgelineChartBasic() {
  return (
    <RidgelineChart
      data={days}
      index="month"
      valueKey="degrees"
      format={{ style: "unit", unit: "celsius" }}
      label="Temperature of the day by month"
      indexLabel="Month"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
