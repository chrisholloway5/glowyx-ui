"use client";

import { SegmentedControl, SegmentedControlItem } from "glowyx-ui";
import { useState } from "react";

const visitors = { day: "412 visitors", week: "2,980 visitors", month: "12,460 visitors" };

export default function SegmentedControlBasic() {
  const [period, setPeriod] = useState<keyof typeof visitors>("week");

  return (
    <div className="flex flex-col items-center gap-3">
      <SegmentedControl aria-label="Period" value={period} onValueChange={setPeriod}>
        <SegmentedControlItem value="day">Day</SegmentedControlItem>
        <SegmentedControlItem value="week">Week</SegmentedControlItem>
        <SegmentedControlItem value="month">Month</SegmentedControlItem>
      </SegmentedControl>
      <p role="status" className="text-muted-foreground text-sm">
        {visitors[period]}
      </p>
    </div>
  );
}
