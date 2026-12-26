"use client";

import { PullToRefresh } from "glowyx-ui";
import { useState } from "react";

export default function PullToRefreshText() {
  const [steps, setSteps] = useState(4210);

  async function fetchSteps() {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setSteps((steps) => steps + 35);
  }

  return (
    <PullToRefresh
      variant="text"
      onRefresh={fetchSteps}
      header={<h3 className="font-semibold">Steps today</h3>}
      className="w-full max-w-sm"
    >
      <p className="py-3 text-3xl tabular-nums" suppressHydrationWarning>
        {steps.toLocaleString("en-US")}
      </p>
    </PullToRefresh>
  );
}
