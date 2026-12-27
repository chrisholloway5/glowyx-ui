"use client";

import { type AccessEntry, AccessList } from "glowyx-ui";
import { useState } from "react";

const rights = [
  { id: "view", label: "Can view" },
  { id: "edit", label: "Can edit" },
  { id: "own", label: "Owner", hint: "Also who gets in" },
];

export default function AccessListBasic() {
  const [entries, setEntries] = useState<AccessEntry[]>([
    { id: "ana", kind: "person", name: "Ana Silva", detail: "ana@example.com", right: "own" },
    { id: "ben", kind: "person", name: "Ben Okoro", detail: "ben@example.com", right: "edit" },
    { id: "sales", kind: "group", name: "Sales team", detail: "6 people", right: "view" },
    {
      id: "company",
      kind: "group",
      name: "Everybody at the company",
      right: "view",
      inherited: { from: "Company folder" },
    },
  ]);
  return (
    <AccessList
      entries={entries}
      rights={rights}
      owner="own"
      locale="en-US"
      onRightChange={(id, right) =>
        setEntries((all) => all.map((each) => (each.id === id ? { ...each, right } : each)))
      }
      onRemove={(id) => setEntries((all) => all.filter((each) => each.id !== id))}
    />
  );
}
