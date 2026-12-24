import { AreaChart } from "glowyx-ui";

const plans = [
  { month: "Jan", free: 820, team: 410, business: 160 },
  { month: "Feb", free: 860, team: 470, business: 190 },
  { month: "Mar", free: 910, team: 520, business: 260 },
  { month: "Apr", free: 940, team: 610, business: 310 },
];

export default function ChartTooltipBasic() {
  return (
    <AreaChart
      data={plans}
      index="month"
      series={[
        { key: "business", label: "Business" },
        { key: "team", label: "Team" },
        { key: "free", label: "Free" },
      ]}
      tooltip={{ sort: "value" }}
      label="Accounts by plan"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
