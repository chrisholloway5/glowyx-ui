import { DryRun, type DryRunPlan } from "glowyx-ui";

const plan: DryRunPlan = {
  counts: { add: 0, change: 0, remove: 1200, skip: 0 },
  items: Array.from({ length: 1200 }, (_, i) => ({
    id: String(i),
    kind: "remove",
    title: `Pneumonoultramicroscopicsilicovolcanoconiosis record number ${i + 1}`,
  })),
};

export function Large() {
  return (
    <DryRun plan={plan} stopAt={{ remove: 10 }} runLabel="Remove" locale="de-DE" onRun={() => {}} />
  );
}
