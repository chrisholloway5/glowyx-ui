"use client";

import { Button, Skeleton, useTargetRect } from "glowyx-ui";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const words = {
  idle: "Load the report to see its total marked.",
  waiting: "Waiting for the total.",
  found: "The total is marked.",
  missing: "The total never came.",
};

export default function UseTargetRectLate() {
  const [report, setReport] = useState<"none" | "loading" | "ready">("none");
  const { rect, status } = useTargetRect(report === "none" ? null : '[data-tour="total"]', {
    padding: 4,
  });

  useEffect(() => {
    if (report !== "loading") return;
    const timer = setTimeout(() => setReport("ready"), 1000);
    return () => clearTimeout(timer);
  }, [report]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Button
        variant="outline"
        className="self-start"
        loading={report === "loading"}
        onClick={() => setReport("loading")}
      >
        {report === "none" ? "Load report" : "Load again"}
      </Button>
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 rounded-lg border border-border bg-card px-4 py-2 text-card-foreground text-sm">
        <span>Sales in March</span>
        {report === "ready" ? (
          <span data-tour="total" className="font-medium tabular-nums">
            £18,240
          </span>
        ) : (
          <Skeleton className="h-4 w-16" />
        )}
      </div>
      <p role="status" className="text-muted-foreground text-sm">
        {words[status]}
      </p>
      {rect &&
        createPortal(
          <div
            aria-hidden="true"
            className="pointer-events-none fixed z-10 rounded-md outline-2 outline-primary"
            style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
          />,
          document.body,
        )}
    </div>
  );
}
