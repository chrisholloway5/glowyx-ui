"use client";

import {
  Card,
  CardContent,
  SegmentedControl,
  SegmentedControlItem,
  ViewSwap,
  ViewSwapPanel,
} from "glowyx-ui";
import { useState } from "react";

const plans = {
  walk: { title: "On foot", time: "42 min", way: "Along the canal, then through Lindley Park." },
  bus: { title: "By bus", time: "19 min", way: "Line 4 from Mill Lane, every ten minutes." },
  bike: { title: "By bicycle", time: "14 min", way: "The canal path all the way, and flat." },
};
type Way = keyof typeof plans;

export default function ViewSwapChoice() {
  const [way, setWay] = useState<Way>("walk");
  return (
    <div className="flex w-full max-w-xs flex-col gap-4">
      <SegmentedControl aria-label="How to get there" value={way} onValueChange={setWay}>
        <SegmentedControlItem value="walk">Foot</SegmentedControlItem>
        <SegmentedControlItem value="bus">Bus</SegmentedControlItem>
        <SegmentedControlItem value="bike">Bicycle</SegmentedControlItem>
      </SegmentedControl>
      <Card className="py-5">
        <CardContent>
          <ViewSwap value={way}>
            {(Object.keys(plans) as Way[]).map((name) => (
              <ViewSwapPanel key={name} value={name}>
                <h3 className="font-semibold">{plans[name].title}</h3>
                <p className="mt-1 font-bold text-3xl tabular-nums">{plans[name].time}</p>
                <p className="mt-2 text-muted-foreground text-sm">{plans[name].way}</p>
              </ViewSwapPanel>
            ))}
          </ViewSwap>
        </CardContent>
      </Card>
    </div>
  );
}
