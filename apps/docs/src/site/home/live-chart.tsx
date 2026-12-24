"use client";

import { BarChart, DonutChart, LineChart, Sparkline } from "glowyx-ui";
import type { ReactNode } from "react";

/*
 * The charts as they stand on the wall. Its first row is live as a whole, so that the lamp above it
 * recolours what one came for. They bring little code: the form has fetched Line Chart already.
 */

const orders = [
  { month: "Jul", online: 42, shop: 30 },
  { month: "Aug", online: 48, shop: 33 },
  { month: "Sep", online: 45, shop: 36 },
  { month: "Oct", online: 61, shop: 34 },
  { month: "Nov", online: 72, shop: 41 },
  { month: "Dec", online: 88, shop: 46 },
];
const visits = [
  { source: "Search", visits: 4200 },
  { source: "Direct", visits: 2600 },
  { source: "Social", visits: 1500 },
  { source: "Email", visits: 700 },
];
const week = [
  { day: "Mon", orders: 42 },
  { day: "Tue", orders: 51 },
  { day: "Wed", orders: 48 },
  { day: "Thu", orders: 60 },
  { day: "Fri", orders: 74 },
  { day: "Sat", orders: 91 },
  { day: "Sun", orders: 66 },
];

const Plate = ({ children }: { children: ReactNode }) => (
  <div className="flex h-full flex-col justify-center p-3 text-foreground">{children}</div>
);

export const LiveLine = () => (
  <Plate>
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
  </Plate>
);

export const LiveDonut = () => (
  <Plate>
    <DonutChart
      data={visits}
      index="source"
      series={{ key: "visits", label: "Visits" }}
      label="Traffic sources"
      locale="en-US"
      className="w-full"
    />
  </Plate>
);

export const LiveBars = () => (
  <Plate>
    <BarChart
      data={week}
      index="day"
      series={[{ key: "orders", label: "Orders" }]}
      label="Orders by weekday"
      locale="en-US"
      className="h-full"
    />
  </Plate>
);

export const LiveSparkline = () => (
  <Plate>
    <div className="flex items-center justify-center gap-3">
      <span className="font-semibold text-2xl tabular-nums">$12,480</span>
      <Sparkline data={[1480, 1620, 1550, 1790, 1860, 2040, 2140]} />
      <span className="text-muted-foreground text-sm">up 8%</span>
    </div>
  </Plate>
);
