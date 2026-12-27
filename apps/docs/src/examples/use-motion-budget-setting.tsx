"use client";

import { SegmentedControl, SegmentedControlItem, useMotionBudget } from "glowyx-ui";
import { useState } from "react";

export default function UseMotionBudgetSetting() {
  const device = useMotionBudget();
  const [choice, setChoice] = useState("device");
  // Less motion in the system counts more than a setting of the page.
  const budget = choice === "device" || device === "still" ? device : choice;

  return (
    <div className="flex w-full max-w-md flex-col items-start gap-4">
      <SegmentedControl aria-label="Effects" value={choice} onValueChange={setChoice}>
        <SegmentedControlItem value="device">As the device can</SegmentedControlItem>
        <SegmentedControlItem value="full">All</SegmentedControlItem>
        <SegmentedControlItem value="less">Few</SegmentedControlItem>
      </SegmentedControl>
      <div
        className={`w-full rounded-lg border border-border bg-card p-5 ${
          budget === "full"
            ? "shadow-xl transition-transform duration-500 hover:-translate-y-1"
            : ""
        }`}
      >
        <p className="font-medium">Ferry to Tobermory</p>
        <p className="text-muted-foreground text-sm">
          {budget === "full"
            ? "This card has a wide shadow and rises under the pointer."
            : "This card is flat and lies still."}
        </p>
      </div>
    </div>
  );
}
