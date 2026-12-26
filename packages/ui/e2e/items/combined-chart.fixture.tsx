import { CombinedChart } from "glowyx-ui";

const rows = [
  { month: "Jan", orders: 100, web: 40, returns: -20, rate: 0.02 },
  { month: "Feb", orders: 200, web: 60, returns: -10, rate: 0.04 },
  { month: "Mar", orders: 150, web: 90, returns: -40, rate: 0.03 },
  { month: "Apr", orders: 250, web: 50, returns: -30, rate: 0.05 },
];

/** Bars that go both ways, against a rate on an axis of its own. */
export const Both = () => (
  <CombinedChart
    data={rows}
    index="month"
    series={[
      { key: "orders", label: "Orders", type: "bar", stack: "sales" },
      { key: "web", label: "Web", type: "bar", stack: "sales" },
      { key: "returns", label: "Returns", type: "bar", stack: "sales" },
      {
        key: "rate",
        label: "Rate",
        type: "line",
        axis: "end",
        format: { style: "percent" },
      },
    ]}
    dots="all"
    legend="toggle"
    label="Shop"
    locale="en-US"
    animate="none"
  />
);

/** A stack beside a bar alone, with points over them. */
export const Beside = () => (
  <CombinedChart
    data={rows}
    index="month"
    series={[
      { key: "orders", label: "Orders", type: "bar", stack: "sales" },
      { key: "web", label: "Web", type: "bar", stack: "sales" },
      { key: "returns", label: "Returns", type: "bar" },
      { key: "rate", label: "Rate", type: "points", axis: "end" },
    ]}
    label="Shop"
    locale="en-US"
    animate="none"
  />
);
