"use client";

import { DryRun, type DryRunPlan } from "glowyx-ui";

const plan: DryRunPlan = {
  counts: { add: 0, change: 0, remove: 3, skip: 0 },
  items: [
    { id: "1", kind: "remove", title: "Old price list 2019" },
    { id: "2", kind: "remove", title: "Old price list 2020" },
    { id: "3", kind: "remove", title: "Old price list 2021" },
  ],
};

export default function DryRunRefused() {
  return (
    <DryRun
      title="Tidy up price lists"
      plan={plan}
      stopAt={{ remove: 3 }}
      runLabel="Remove 3 price lists"
      locale="en-US"
      onRun={() => Promise.reject(new Error("A price list is still in use."))}
    />
  );
}
