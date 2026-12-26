import { CombinedChart } from "glowyx-ui";

const weeks = [
  { week: "W 31", orders: 412, rate: 0.021 },
  { week: "W 32", orders: 468, rate: 0.023 },
  { week: "W 33", orders: 455, rate: 0.022 },
  { week: "W 34", orders: 530, rate: 0.026 },
  { week: "W 35", orders: 611, rate: 0.031 },
  { week: "W 36", orders: 587, rate: 0.029 },
  { week: "W 37", orders: 640, rate: 0.034 },
  { week: "W 38", orders: 702, rate: 0.033 },
];

export default function CombinedChartTwoAxes() {
  return (
    <CombinedChart
      data={weeks}
      index="week"
      series={[
        {
          key: "rate",
          label: "Visitors who buy",
          type: "line",
          axis: "end",
          format: { style: "percent", maximumFractionDigits: 1 },
        },
        { key: "orders", label: "Orders", type: "bar" },
      ]}
      dots="all"
      legend="toggle"
      valueAxis={{ title: "Orders" }}
      endAxis={{ title: "Visitors who buy" }}
      label="Orders and visitors who buy, by week"
      className="w-full"
    />
  );
}
