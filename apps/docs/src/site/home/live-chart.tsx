"use client";

import { LineChart } from "glowyx-ui";

const orders = [
  { month: "Jul", online: 42, shop: 30 },
  { month: "Aug", online: 48, shop: 33 },
  { month: "Sep", online: 45, shop: 36 },
  { month: "Oct", online: 61, shop: 34 },
  { month: "Nov", online: 72, shop: 41 },
  { month: "Dec", online: 88, shop: 46 },
];

/** Line Chart as it stands on the wall. */
export function LiveChart() {
  return (
    <div className="h-full p-4">
      <LineChart
        data={orders}
        index="month"
        series={[
          { key: "online", label: "Online", area: true },
          { key: "shop", label: "In the shop" },
        ]}
        legend={false}
        label="Orders by month"
        locale="en-US"
        className="h-full"
      />
    </div>
  );
}
