import { LineChart } from "glowyx-ui";

const days = [
  { day: "Mon 9 Dec", orders: 184, before: 161, dayBefore: "Mon 2 Dec" },
  { day: "Tue 10 Dec", orders: 161, before: 150, dayBefore: "Tue 3 Dec" },
  { day: "Wed 11 Dec", orders: 193, before: 170, dayBefore: "Wed 4 Dec" },
  { day: "Thu 12 Dec", orders: 201, before: 190, dayBefore: "Thu 5 Dec" },
  { day: "Fri 13 Dec", orders: 232, before: 215, dayBefore: "Fri 6 Dec" },
  { day: "Sat 14 Dec", orders: 278, before: 254, dayBefore: "Sat 7 Dec" },
  { day: "Sun 15 Dec", orders: 241, before: 229, dayBefore: "Sun 8 Dec" },
];

export default function LineChartPrevious() {
  return (
    <LineChart
      data={days}
      index="day"
      series={[
        { key: "orders", label: "This week", area: true },
        {
          key: "before",
          label: "Last week",
          color: "var(--muted-foreground)",
          rowLabelKey: "dayBefore",
        },
      ]}
      label="Orders this week and last week"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
