"use client";

import {
  Badge,
  BorderBeam,
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "glowyx-ui";
import { useState } from "react";

export default function BorderBeamRecommendedPlan() {
  const [paused, setPaused] = useState(false);

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-6">
      <Card className="relative w-full">
        <CardHeader>
          <CardTitle>Team plan</CardTitle>
          <CardDescription>For teams that ship every week.</CardDescription>
          <CardAction>
            <Badge variant="secondary">Recommended</Badge>
          </CardAction>
        </CardHeader>
        <CardContent>
          <span className="font-semibold text-3xl">€24</span> a month for each person
        </CardContent>
        <CardFooter>
          <Button className="w-full">Choose Team</Button>
        </CardFooter>
        <BorderBeam paused={paused} />
      </Card>
      <Button
        variant="ghost"
        size="sm"
        className="motion-reduce:hidden"
        onClick={() => setPaused(!paused)}
      >
        {paused ? "Resume motion" : "Pause motion"}
      </Button>
    </div>
  );
}
