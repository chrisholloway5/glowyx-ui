"use client";

import { DryRun, type DryRunPlan } from "glowyx-ui";

const plan: DryRunPlan = {
  counts: { add: 2, change: 1, remove: 0, skip: 1 },
  items: [
    { id: "1", kind: "add", title: "Nora Haddad", detail: "nora@northwind.example" },
    { id: "2", kind: "add", title: "Jonas Weber", detail: "jonas@northwind.example" },
    { id: "3", kind: "change", title: "Lina Park", detail: "Phone: 555 0134 to 555 0188" },
    { id: "4", kind: "skip", title: "Row 17", reason: "No email address" },
  ],
};

export default function DryRunBasic() {
  return <DryRun plan={plan} runLabel="Import 3 customers" locale="en-US" onRun={() => {}} />;
}
