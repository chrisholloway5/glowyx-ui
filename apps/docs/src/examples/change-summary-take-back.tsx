"use client";

import { ChangeSummary, type SummaryChange } from "glowyx-ui";
import { useState } from "react";

const start: SummaryChange[] = [
  { name: "role", label: "Role", before: "Editor", after: "Owner", tone: "warning" },
  { name: "team", label: "Team", before: "Sales", after: "Support" },
  { name: "phone", label: "Phone", before: "", after: "555 0188" },
];

export default function ChangeSummaryTakeBack() {
  const [changes, setChanges] = useState(start);
  return (
    <ChangeSummary
      changes={changes}
      onTakeBack={(name) => setChanges((all) => all.filter((change) => change.name !== name))}
    />
  );
}
