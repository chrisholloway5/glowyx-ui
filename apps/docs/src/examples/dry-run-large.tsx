"use client";

import { DryRun, type DryRunPlan } from "glowyx-ui";

const plan: DryRunPlan = {
  counts: { add: 0, change: 10_000, remove: 0, skip: 0 },
  items: Array.from({ length: 10_000 }, (_, i) => ({
    id: String(i),
    kind: "change",
    title: `Product ${i + 1}`,
    detail: "New price list",
  })),
};

export default function DryRunLarge() {
  return (
    <DryRun
      plan={plan}
      runLabel="Change 10,000 products"
      stopAt={{ change: 500 }}
      locale="en-US"
      onRun={() => {}}
    />
  );
}
