"use client";

import {
  AreaChart,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ChartZoom,
  ChartZoomToolbar,
} from "glowyx-ui";
import { useRef } from "react";

const weeks = Array.from({ length: 78 }, (_, week) => ({
  week: new Date(Date.UTC(2025, 0, 6 + week * 7)).toISOString().slice(0, 10),
  members: Math.round(1_200 + week * 31 + 60 * Math.sin(week / 4) + ((week * 13) % 9) * 6),
}));

export default function ChartZoomHeader() {
  const header = useRef<HTMLElement>(null);
  return (
    <Card className="w-full max-w-xl">
      <CardHeader>
        <CardTitle>Members</CardTitle>
        <CardDescription>By the week, since January 2025</CardDescription>
        <CardAction ref={header} className="min-h-6" />
      </CardHeader>
      <CardContent>
        <AreaChart
          data={weeks}
          index="week"
          indexScale="time"
          series={[{ key: "members", label: "Members" }]}
          label="Members by the week"
          locale="en-US"
        >
          <ChartZoom toolbar="none" />
          <ChartZoomToolbar container={header} />
        </AreaChart>
      </CardContent>
    </Card>
  );
}
