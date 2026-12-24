"use client";

import { Button, Card, CardDescription, CardHeader, CardTitle, GridPattern } from "glowyx-ui";
import { useState } from "react";

export default function GridPatternLines() {
  const [paused, setPaused] = useState(false);
  return (
    <div className="relative isolate flex min-h-96 w-full flex-col items-center justify-center gap-6 overflow-hidden rounded-lg px-6 text-center">
      <GridPattern variant="lines" quiet={false} paused={paused} />
      <Card className="w-full max-w-sm text-start">
        <CardHeader>
          <CardTitle>Launch plan</CardTitle>
          <CardDescription>Three steps from draft to release.</CardDescription>
        </CardHeader>
      </Card>
      {/* Outlined, because it has a ground of its own: no line runs through its words. */}
      <Button
        variant="outline"
        size="sm"
        className="motion-reduce:hidden"
        onClick={() => setPaused(!paused)}
      >
        {paused ? "Resume motion" : "Pause motion"}
      </Button>
    </div>
  );
}
