"use client";

import {
  ConnectionNotice,
  type ConnectionNoticeProps,
  SegmentedControl,
  SegmentedControlItem,
} from "glowyx-ui";
import { useState } from "react";

type Variant = NonNullable<ConnectionNoticeProps["variant"]>;
type Status = NonNullable<ConnectionNoticeProps["status"]>;

export default function ConnectionNoticeVariants() {
  const [variant, setVariant] = useState<Variant>("pill");
  const [status, setStatus] = useState<Status>("online");

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <SegmentedControl
        aria-label="Look"
        value={variant}
        onValueChange={(value) => setVariant(value as Variant)}
      >
        <SegmentedControlItem value="pill">Pill</SegmentedControlItem>
        <SegmentedControlItem value="bar">Bar</SegmentedControlItem>
        <SegmentedControlItem value="toast">Toast</SegmentedControlItem>
      </SegmentedControl>
      <SegmentedControl
        aria-label="Connection"
        value={status}
        onValueChange={(value) => setStatus(value as Status)}
      >
        <SegmentedControlItem value="online">Online</SegmentedControlItem>
        <SegmentedControlItem value="offline">Offline</SegmentedControlItem>
        <SegmentedControlItem value="unreachable">No answer</SegmentedControlItem>
        <SegmentedControlItem value="degraded">Weak</SegmentedControlItem>
      </SegmentedControl>
      {/* Stands for a page: contain-layout keeps the notice in here instead of in the window. */}
      <div className="h-40 w-full overflow-hidden rounded-lg border border-border contain-layout">
        <ConnectionNotice
          variant={variant}
          status={status}
          onRetry={() => setStatus("online")}
          graceMs={0}
        />
      </div>
    </div>
  );
}
