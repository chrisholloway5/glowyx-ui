"use client";

import {
  BarChart,
  Button,
  ChartPanel,
  ChartPanelActions,
  ChartPanelContent,
  ChartPanelDescription,
  ChartPanelHeader,
  ChartPanelTitle,
  SegmentedControl,
  SegmentedControlItem,
} from "glowyx-ui";
import { useState } from "react";

const repairs = [
  { part: "Screen", inside: 34, outside: 12 },
  { part: "Battery", inside: 28, outside: 0 },
  { part: "Hinge", inside: 9, outside: 7 },
  { part: "Keyboard", inside: 6, outside: 0 },
];

export default function ChartPanelEmpty() {
  const [shop, setShop] = useState("market");
  // The shop at the station has just opened.
  const rows = shop === "station" ? [] : repairs;

  return (
    <ChartPanel status={rows.length > 0 ? "ready" : "empty"} className="w-full max-w-xl">
      <ChartPanelHeader>
        <ChartPanelTitle>Repairs by part</ChartPanelTitle>
        <ChartPanelDescription>June 2026</ChartPanelDescription>
        <ChartPanelActions>
          <SegmentedControl aria-label="Shop" size="sm" value={shop} onValueChange={setShop}>
            <SegmentedControlItem value="market">Market Street</SegmentedControlItem>
            <SegmentedControlItem value="station">Station</SegmentedControlItem>
          </SegmentedControl>
        </ChartPanelActions>
      </ChartPanelHeader>
      <ChartPanelContent
        emptyLabel="No repairs at the station in June"
        emptyAction={
          <Button variant="outline" size="sm" onClick={() => setShop("market")}>
            Show Market Street
          </Button>
        }
      >
        <BarChart
          data={rows}
          index="part"
          series={[
            { key: "inside", label: "Under warranty" },
            { key: "outside", label: "Paid for" },
          ]}
          label="Repairs by part"
          locale="en-US"
        />
      </ChartPanelContent>
    </ChartPanel>
  );
}
